import os
import json
import threading
import numpy as np
import pandas as pd
import torch
from typing import Dict, Any, List

from .two_tower_net import AaruTwoTowerNet
from .consumer_economics import ConsumerEconomicsEngine
from .semantic_analyzer import ProductSemanticAnalyzer

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MODELS_DIR = os.path.join(BASE_DIR, "models")


class Stage1Predictor:
    """
    AARU Stage 1 Quantitative Market Predictor powered by AaruTwoTowerNet.
    Thread-safe CPU inference with OOV <UNK> fallback, input sanitization,
    and deterministic economic fallback if model checkpoints are unavailable.
    """

    def __init__(self, models_dir: str = MODELS_DIR):
        self.models_dir = models_dir
        self.device = torch.device("cpu")
        self.model_lock = threading.RLock()
        self.is_two_tower = False
        self.model = None
        self.meta: Dict[str, Any] = {}
        self.num_prod_numeric = 8
        self.cities: List[str] = []
        self.states: List[str] = []
        self.occupations: List[str] = []
        self.tech_adoptions: List[str] = []
        self.educations: List[str] = []
        self.categories: List[str] = []
        self.perception_classes = ["Great Value", "Fair", "Too Expensive"]
        self.city2idx: Dict[str, int] = {}
        self.state2idx: Dict[str, int] = {}
        self.occ2idx: Dict[str, int] = {}
        self.tech2idx: Dict[str, int] = {}
        self.edu2idx: Dict[str, int] = {}
        self.cat2idx: Dict[str, int] = {}

        self.reload_weights()

    def reload_weights(self, weights_filename: str = "two_tower_market_net.pt") -> bool:
        """Safely (re)load model weights and metadata under the inference lock."""
        meta_path = os.path.join(self.models_dir, "two_tower_meta.json")
        weights_path = os.path.join(self.models_dir, weights_filename)

        with self.model_lock:
            if not (os.path.exists(meta_path) and os.path.exists(weights_path)):
                self.is_two_tower = False
                self.model = None
                return False

            with open(meta_path, "r", encoding="utf-8") as f:
                self.meta = json.load(f)

            self.cities = self.meta.get("cities", [])
            self.states = self.meta.get("states", [])
            self.occupations = self.meta.get("occupations", [])
            self.tech_adoptions = self.meta.get("tech_adoptions", [])
            self.educations = self.meta.get("educations", [])
            self.categories = self.meta.get("categories", [])
            self.perception_classes = self.meta.get(
                "perception_classes", ["Great Value", "Fair", "Too Expensive"]
            )

            self.city2idx = {c: i for i, c in enumerate(self.cities)}
            self.state2idx = {s: i for i, s in enumerate(self.states)}
            self.occ2idx = {o: i for i, o in enumerate(self.occupations)}
            self.tech2idx = {t: i for i, t in enumerate(self.tech_adoptions)}
            self.edu2idx = {e: i for i, e in enumerate(self.educations)}
            self.cat2idx = {c: i for i, c in enumerate(self.categories)}

            state_dict = torch.load(weights_path, map_location=self.device, weights_only=True)

            # Verify checkpoint has zero non-finite tensors
            for name, tensor in state_dict.items():
                if not torch.isfinite(tensor).all():
                    raise ValueError(f"Non-finite weights detected in checkpoint tensor: {name}")

            num_cities = state_dict["user_tower.city_embed.weight"].shape[0]
            num_states = state_dict["user_tower.state_embed.weight"].shape[0]
            num_occupations = state_dict["user_tower.occ_embed.weight"].shape[0]
            num_tech = state_dict["user_tower.tech_embed.weight"].shape[0]
            num_edu = state_dict["user_tower.edu_embed.weight"].shape[0]
            num_cat = state_dict["product_tower.cat_embed.weight"].shape[0]

            latent_dim = int(self.meta.get("latent_dim", 128))
            num_prod_numeric = int(self.meta.get("num_prod_numeric", 8))

            model = AaruTwoTowerNet(
                num_cities=num_cities,
                num_states=num_states,
                num_occupations=num_occupations,
                num_tech_adoptions=num_tech,
                num_educations=num_edu,
                num_categories=num_cat,
                num_user_numeric=20,
                num_prod_numeric=num_prod_numeric,
                latent_dim=latent_dim,
            ).to(self.device)

            model.load_state_dict(state_dict)
            model.eval()
            self.model = model
            self.is_two_tower = True
            self.num_prod_numeric = num_prod_numeric
            return True

    def _resolve_category_idx(self, category: str) -> int:
        """Resolve exact, fuzzy keyword, or <UNK>/hashed fallback category index."""
        if not self.model:
            return 0
        max_cat = self.model.product_tower.cat_embed.num_embeddings
        if category in self.cat2idx:
            return min(max(self.cat2idx[category], 0), max_cat - 1)

        cat_lower = str(category or "").lower().strip()
        for known, idx in self.cat2idx.items():
            k_low = known.lower()
            if k_low != "<unk>" and (k_low in cat_lower or cat_lower in k_low):
                return min(max(idx, 0), max_cat - 1)

        return min(max(self.cat2idx.get("<UNK>", 0), 0), max_cat - 1)

    @staticmethod
    def _lookup_clamped(mapping: Dict[str, int], values: List[Any], max_size: int) -> np.ndarray:
        unk_idx = mapping.get("<UNK>", 0)
        out = np.empty(len(values), dtype=np.int64)
        for i, val in enumerate(values):
            idx = mapping.get(str(val), unk_idx)
            out[i] = idx if 0 <= idx < max_size else 0
        return out

    @staticmethod
    def _lookup_clamped_series(mapping: Dict[str, int], series: pd.Series, max_size: int) -> np.ndarray:
        unk_idx = min(max(mapping.get("<UNK>", 0), 0), max_size - 1)
        arr = series.fillna("").astype(str).map(mapping).fillna(unk_idx).to_numpy(dtype=np.int64)
        return np.clip(arr, 0, max_size - 1)

    def predict_dataframe_vectorized(
        self,
        df: pd.DataFrame,
        product: Dict[str, Any],
        benchmark_info: Dict[str, Any] | None = None,
    ) -> Dict[str, Any]:
        """
        Zero-dict vectorized scoring over a Pandas DataFrame batch (e.g. 50,000 rows from DuckDB).
        Returns NumPy arrays for ultra-fast, low-memory aggregation up to 1.47 Crore profiles.
        """
        n = len(df)
        if n == 0:
            return {"count": 0}

        price = max(float(product.get("price_inr") or 2999.0), 1.0)
        category = str(product.get("category") or "General")
        name = str(product.get("name") or "Product Concept")
        desc = str(product.get("description") or "")
        specs = product.get("specs") if isinstance(product.get("specs"), dict) else {}

        sem = ProductSemanticAnalyzer.analyze(name, price, category, desc, specs)
        if benchmark_info is None:
            benchmark_info = ConsumerEconomicsEngine.get_benchmark(
                category,
                price,
                product_name=name,
                live_market_median=product.get("live_market_median"),
                live_competitors=product.get("live_competitors"),
            )
        bench_delta = float(np.clip(benchmark_info.get("price_delta_pct", 0.0) / 100.0, -1.0, 3.0))

        incomes = np.clip(
            np.nan_to_num(
                pd.to_numeric(df["income_inr"] if "income_inr" in df else pd.Series(500000, index=df.index), errors="coerce").fillna(500000).to_numpy(dtype=np.float64),
                nan=500000.0,
                posinf=50000000.0,
                neginf=12000.0,
            ),
            12000.0,
            None,
        )
        log_income = np.log1p(incomes)

        psych_cols = [
            "age", "health_consciousness", "price_sensitivity", "risk_taking",
            "impulse_buying", "discount_preference", "premium_preference",
            "openness", "conscientiousness", "extraversion", "agreeableness",
            "neuroticism", "confidence", "optimism", "patience", "curiosity", "practicality",
        ]
        psych_matrix = np.empty((n, len(psych_cols)), dtype=np.float32)
        for j, col in enumerate(psych_cols):
            if col in df:
                vals = np.nan_to_num(
                    pd.to_numeric(df[col], errors="coerce").fillna(50.0).to_numpy(dtype=np.float32),
                    nan=50.0,
                    posinf=100.0,
                    neginf=0.0,
                )
            else:
                vals = np.full(n, 50.0, dtype=np.float32)
            psych_matrix[:, j] = np.clip(vals / 100.0, 0.0, 1.5)

        occ_series = (df["occupation"] if "occupation" in df else pd.Series(["Professional"] * n, index=df.index)).fillna("Professional").astype(str)
        ages = np.clip(
            pd.to_numeric(df["age"] if "age" in df else pd.Series(30, index=df.index), errors="coerce").fillna(30).to_numpy(dtype=np.float64),
            18,
            100,
        ).astype(int)
        risk_vals = psych_matrix[:, 3] * 100.0

        fin = ConsumerEconomicsEngine.calculate_financing_batch_vectorized(
            price_inr=price,
            incomes=incomes,
            occupations_series=occ_series,
            ages=ages,
            risk_taking=risk_vals,
            category=category,
            product_name=name,
        )
        credit_scores = fin["credit_scores"]
        gatekeeper_scores = fin["gatekeeper_scores"]
        cash_strains = fin["cash_strains"]
        emi_strains = fin["emi_strains"]
        is_emi_app = fin["is_emi_applicable"]
        has_emi_adv = fin["has_emi_advantage"]

        if not self.is_two_tower or self.model is None:
            c_int = np.clip(75.0 / (1.0 + cash_strains), 2.0, 96.0)
            if is_emi_app:
                e_int = np.clip(80.0 / (1.0 + emi_strains) * (0.3 + 0.7 * credit_scores), c_int, 96.0)
            else:
                e_int = c_int.copy()
            blended = np.where(is_emi_app & has_emi_adv, 0.35 * c_int + 0.65 * e_int, c_int)
            ratings = np.clip(2.8 + blended / 50.0, 1.0, 5.0)
            perc_idx = np.where(cash_strains < 0.1, 0, np.where(cash_strains > 0.8, 2, 1))
            affinities = np.full(n, 0.5, dtype=np.float32)
            param_count = 0
        else:
            u_num = np.nan_to_num(
                np.column_stack([
                    (log_income - 13.0) / 1.5,
                    credit_scores.reshape(-1, 1),
                    gatekeeper_scores.reshape(-1, 1),
                    psych_matrix,
                ]).astype(np.float32),
                nan=0.0,
                posinf=5.0,
                neginf=-5.0,
            )

            with self.model_lock:
                param_count = sum(p.numel() for p in self.model.parameters())
                u_cat = np.empty((n, 5), dtype=np.int64)
                u_cat[:, 0] = self._lookup_clamped_series(self.city2idx, df["city"] if "city" in df else pd.Series([""] * n), self.model.user_tower.city_embed.num_embeddings)
                u_cat[:, 1] = self._lookup_clamped_series(self.state2idx, df["state"] if "state" in df else pd.Series([""] * n), self.model.user_tower.state_embed.num_embeddings)
                u_cat[:, 2] = self._lookup_clamped_series(self.occ2idx, occ_series, self.model.user_tower.occ_embed.num_embeddings)
                u_cat[:, 3] = self._lookup_clamped_series(self.tech2idx, df["technology_adoption"] if "technology_adoption" in df else pd.Series([""] * n), self.model.user_tower.tech_embed.num_embeddings)
                u_cat[:, 4] = self._lookup_clamped_series(self.edu2idx, df["education"] if "education" in df else pd.Series([""] * n), self.model.user_tower.edu_embed.num_embeddings)

                matched_cat_idx = self._resolve_category_idx(category)
                p_cat = torch.full((n,), matched_cat_idx, dtype=torch.long, device=self.device)

                full_text = f"{name} {category} {desc} " + " ".join(f"{k}:{v}" for k, v in specs.items())
                p_bow_single = self.model.text_encoder.text_to_bow(full_text)
                p_bow = p_bow_single.unsqueeze(0).expand(n, -1).contiguous().to(dtype=torch.float32, device=self.device)

                log_price = float(np.log1p(price))
                has_emi_flag = 1.0 if is_emi_app else 0.0
                high_ticket = 1.0 if price >= 40000.0 else 0.0
                is_consumable = float(ConsumerEconomicsEngine.get_consumable_index(category, name))
                is_luxury = 1.0 if price >= 2500.0 else 0.0
                durability = 1.0 - is_consumable
                entry_barrier = float(np.clip(np.mean(cash_strains) / 5.0, 0.0, 1.0))

                if getattr(self, "num_prod_numeric", 8) == 8:
                    p_num_row = np.array(
                        [(log_price - 8.0) / 3.0, has_emi_flag, high_ticket, bench_delta, is_consumable, is_luxury, durability, entry_barrier],
                        dtype=np.float32,
                    )
                else:
                    p_num_row = np.array(
                        [(log_price - 8.0) / 3.0, has_emi_flag, high_ticket, bench_delta, 0.0, 0.0],
                        dtype=np.float32,
                    )
                p_num_row = np.nan_to_num(p_num_row, nan=0.0, posinf=5.0, neginf=-5.0)
                p_num = torch.tensor(p_num_row, dtype=torch.float32, device=self.device).unsqueeze(0).expand(n, -1).contiguous()

                strains = torch.tensor(
                    np.nan_to_num(
                        np.column_stack([
                            np.log1p(np.clip(cash_strains, 0.0, 100.0)),
                            np.log1p(np.clip(emi_strains, 0.0, 50.0)),
                            credit_scores,
                            np.full(n, bench_delta, dtype=np.float32),
                        ]),
                        nan=0.0,
                        posinf=5.0,
                        neginf=-5.0,
                    ),
                    dtype=torch.float32,
                    device=self.device,
                )
                u_cat_t = torch.from_numpy(u_cat).to(device=self.device, dtype=torch.long)
                u_num_t = torch.from_numpy(u_num).to(device=self.device, dtype=torch.float32)

                self.model.eval()
                with torch.no_grad():
                    preds = self.model(u_cat_t, u_num_t, p_cat, p_bow, p_num, strains)

            c_int = np.clip(np.nan_to_num(preds["cash_purchase_intent"].cpu().numpy(), nan=35.0, posinf=98.0, neginf=1.0), 0.0, 100.0)
            e_raw = np.clip(np.nan_to_num(preds["financed_purchase_intent"].cpu().numpy(), nan=35.0, posinf=98.0, neginf=1.0), 0.0, 100.0)
            ratings = np.clip(np.nan_to_num(preds["predicted_rating"].cpu().numpy(), nan=3.2, posinf=5.0, neginf=1.0), 1.0, 5.0)
            perc_logits = preds["perception_logits"]
            perc_probs = torch.softmax(perc_logits, dim=-1).cpu().numpy()
            perc_idx = np.clip(perc_logits.argmax(dim=-1).cpu().numpy(), 0, len(self.perception_classes) - 1)
            affinities = np.clip(np.nan_to_num(preds["affinity_score"].cpu().numpy(), nan=0.0, posinf=1.0, neginf=-1.0), -1.0, 1.0)

            use_emi = np.full(n, is_emi_app, dtype=bool) & has_emi_adv
            e_int = np.where(use_emi, e_raw, c_int)
            blended = np.where(use_emi, 0.35 * c_int + 0.65 * e_int, c_int)

        return {
            "count": n,
            "purchase_intent": blended.astype(np.float64),
            "cash_purchase_intent": c_int.astype(np.float64),
            "financed_purchase_intent": e_int.astype(np.float64),
            "predicted_rating": ratings.astype(np.float64),
            "perc_idx": perc_idx.astype(np.int64),
            "perc_probs": perc_probs.astype(np.float64) if self.is_two_tower and self.model is not None else None,
            "neural_affinity_score": affinities.astype(np.float64),
            "benchmark_info": benchmark_info,
            "economic_tier": sem["economic_tier"],
            "model_params_count": param_count,
        }

    def predict_persona(self, persona: Dict[str, Any], product: Dict[str, Any]) -> Dict[str, Any]:
        results = self.predict_batch([persona], product)
        return results[0] if results else {}

    def predict_batch(self, personas_list: List[Dict[str, Any]], product: Dict[str, Any]) -> List[Dict[str, Any]]:
        if not personas_list:
            return []

        price = max(float(product.get("price_inr") or 2999.0), 1.0)
        category = str(product.get("category") or "General")
        name = str(product.get("name") or "Product Concept")
        desc = str(product.get("description") or "")
        specs = product.get("specs") if isinstance(product.get("specs"), dict) else {}

        sem = ProductSemanticAnalyzer.analyze(name, price, category, desc, specs)
        benchmark_info = ConsumerEconomicsEngine.get_benchmark(
            category,
            price,
            product_name=name,
            live_market_median=product.get("live_market_median"),
            live_competitors=product.get("live_competitors"),
        )
        bench_delta = float(np.clip(benchmark_info.get("price_delta_pct", 0.0) / 100.0, -1.0, 3.0))

        df = pd.DataFrame(personas_list)
        n = len(df)

        incomes = np.clip(
            np.nan_to_num(
                pd.to_numeric(df.get("income_inr", 500000), errors="coerce").fillna(500000).values,
                nan=500000.0,
                posinf=50000000.0,
                neginf=12000.0,
            ),
            12000.0,
            None,
        )
        log_income = np.log1p(incomes)

        psych_cols = [
            "age", "health_consciousness", "price_sensitivity", "risk_taking",
            "impulse_buying", "discount_preference", "premium_preference",
            "openness", "conscientiousness", "extraversion", "agreeableness",
            "neuroticism", "confidence", "optimism", "patience", "curiosity", "practicality",
        ]
        psych_matrix = np.zeros((n, len(psych_cols)), dtype=np.float32)
        for j, col in enumerate(psych_cols):
            s = df[col] if col in df else pd.Series([50] * n)
            val = np.nan_to_num(
                pd.to_numeric(s, errors="coerce").fillna(50).values,
                nan=50.0,
                posinf=100.0,
                neginf=0.0,
            )
            psych_matrix[:, j] = np.clip(val / 100.0, 0.0, 1.5)

        occs = df.get("occupation", pd.Series(["Professional"] * n)).fillna("Professional").astype(str).tolist()
        ages = np.clip(
            pd.to_numeric(df.get("age", 30), errors="coerce").fillna(30).values,
            18,
            100,
        ).astype(int)

        credit_scores = np.zeros(n, dtype=np.float32)
        gatekeeper_scores = np.zeros(n, dtype=np.float32)
        cash_strains = np.zeros(n, dtype=np.float32)
        emi_strains = np.zeros(n, dtype=np.float32)
        financing_details_list = []

        for i in range(n):
            risk_val = float(psych_matrix[i, 3] * 100.0)
            fin = ConsumerEconomicsEngine.calculate_financing_options(
                price, float(incomes[i]), occs[i], category=category, risk_taking=risk_val
            )
            credit_scores[i] = fin["credit_eligibility_score"]
            cash_strains[i] = fin["cash_strain"]
            emi_strains[i] = fin["effective_emi_strain"]
            gatekeeper_scores[i] = ConsumerEconomicsEngine.get_gatekeeper_friction(
                int(ages[i]), occs[i], float(incomes[i]), price
            )
            financing_details_list.append(fin)

        u_num = np.nan_to_num(
            np.column_stack([
                (log_income - 13.0) / 1.5,
                credit_scores.reshape(-1, 1),
                gatekeeper_scores.reshape(-1, 1),
                psych_matrix,
            ]).astype(np.float32),
            nan=0.0,
            posinf=5.0,
            neginf=-5.0,
        )

        # Deterministic economic fallback if checkpoint not loaded
        if not self.is_two_tower or self.model is None:
            results = []
            for idx in range(n):
                fin_info = financing_details_list[idx]
                c_int = float(np.clip(75.0 / (1.0 + cash_strains[idx]), 2.0, 96.0))
                e_int = (
                    float(np.clip(80.0 / (1.0 + emi_strains[idx]) * (0.3 + 0.7 * credit_scores[idx]), c_int, 96.0))
                    if fin_info["is_emi_applicable"]
                    else c_int
                )
                blended = 0.35 * c_int + 0.65 * e_int if (fin_info["is_emi_applicable"] and fin_info["has_emi_advantage"]) else c_int
                p_label = "Great Value" if cash_strains[idx] < 0.1 else ("Too Expensive" if cash_strains[idx] > 0.8 else "Fair")
                seg = "Promoter" if (blended >= 60.0 and p_label != "Too Expensive") else ("Detractor" if (blended <= 30.0 or p_label == "Too Expensive") else "Passive")
                results.append({
                    "predicted_rating": round(float(np.clip(2.8 + blended / 50.0, 1.0, 5.0)), 2),
                    "purchase_intent": round(blended, 2),
                    "cash_purchase_intent": round(c_int, 2),
                    "financed_purchase_intent": round(e_int, 2),
                    "retention_affinity": round(blended * 0.85, 2),
                    "nps_prediction": round(float(np.clip(blended / 10.0, 0.0, 10.0)), 2),
                    "nps_segment": seg,
                    "price_perception": p_label,
                    "strain_ratio": round(float(cash_strains[idx]), 3),
                    "effective_emi_strain": round(float(emi_strains[idx]), 3),
                    "credit_eligibility_score": round(float(credit_scores[idx]), 2),
                    "gatekeeper_friction": round(float(gatekeeper_scores[idx]), 2),
                    "neural_affinity_score": 0.5,
                    "best_financing_plan": fin_info["best_emi_plan"],
                    "competitive_benchmark": benchmark_info,
                    "economic_tier": sem["economic_tier"],
                    "model_type": "EconomicFallbackEngine",
                })
            return results

        with self.model_lock:
            u_cat = np.zeros((n, 5), dtype=np.int64)
            u_cat[:, 0] = self._lookup_clamped(
                self.city2idx, df.get("city", pd.Series([""] * n)).tolist(), self.model.user_tower.city_embed.num_embeddings
            )
            u_cat[:, 1] = self._lookup_clamped(
                self.state2idx, df.get("state", pd.Series([""] * n)).tolist(), self.model.user_tower.state_embed.num_embeddings
            )
            u_cat[:, 2] = self._lookup_clamped(
                self.occ2idx, occs, self.model.user_tower.occ_embed.num_embeddings
            )
            u_cat[:, 3] = self._lookup_clamped(
                self.tech2idx, df.get("technology_adoption", pd.Series([""] * n)).tolist(), self.model.user_tower.tech_embed.num_embeddings
            )
            u_cat[:, 4] = self._lookup_clamped(
                self.edu2idx, df.get("education", pd.Series([""] * n)).tolist(), self.model.user_tower.edu_embed.num_embeddings
            )

            matched_cat_idx = self._resolve_category_idx(category)
            p_cat = torch.tensor(np.full(n, matched_cat_idx, dtype=np.int64), dtype=torch.long, device=self.device)

            full_text = f"{name} {category} {desc} " + " ".join(f"{k}:{v}" for k, v in specs.items())
            p_bow_single = self.model.text_encoder.text_to_bow(full_text)
            p_bow = p_bow_single.unsqueeze(0).expand(n, -1).contiguous().to(dtype=torch.float32, device=self.device)

            log_price = float(np.log1p(price))
            has_emi = 1.0 if ConsumerEconomicsEngine.is_emi_applicable_category(category, price, product_name=name) else 0.0
            high_ticket = 1.0 if price >= 40000.0 else 0.0
            is_consumable = float(ConsumerEconomicsEngine.get_consumable_index(category, name))
            is_luxury = 1.0 if price >= 2500.0 else 0.0
            durability = 1.0 - is_consumable
            entry_barrier = float(np.clip(np.mean(cash_strains) / 5.0, 0.0, 1.0))

            target_prod_dim = getattr(self, "num_prod_numeric", 8)
            if target_prod_dim == 8:
                p_num_row = np.array(
                    [(log_price - 8.0) / 3.0, has_emi, high_ticket, bench_delta, is_consumable, is_luxury, durability, entry_barrier],
                    dtype=np.float32,
                )
            else:
                p_num_row = np.array(
                    [(log_price - 8.0) / 3.0, has_emi, high_ticket, bench_delta, 0.0, 0.0],
                    dtype=np.float32,
                )
            p_num_row = np.nan_to_num(p_num_row, nan=0.0, posinf=5.0, neginf=-5.0)
            p_num = torch.tensor(np.tile(p_num_row, (n, 1)), dtype=torch.float32, device=self.device)

            strains = torch.tensor(
                np.nan_to_num(
                    np.column_stack([
                        np.log1p(np.clip(cash_strains, 0.0, 100.0)),
                        np.log1p(np.clip(emi_strains, 0.0, 50.0)),
                        credit_scores,
                        np.full(n, bench_delta, dtype=np.float32),
                    ]),
                    nan=0.0,
                    posinf=5.0,
                    neginf=-5.0,
                ),
                dtype=torch.float32,
                device=self.device,
            )

            u_cat_t = torch.tensor(u_cat, dtype=torch.long, device=self.device)
            u_num_t = torch.tensor(u_num, dtype=torch.float32, device=self.device)

            self.model.eval()
            with torch.no_grad():
                preds = self.model(u_cat_t, u_num_t, p_cat, p_bow, p_num, strains)

        cash_intents = np.nan_to_num(preds["cash_purchase_intent"].cpu().numpy(), nan=35.0, posinf=98.0, neginf=1.0)
        emi_intents = np.nan_to_num(preds["financed_purchase_intent"].cpu().numpy(), nan=35.0, posinf=98.0, neginf=1.0)
        ratings = np.nan_to_num(preds["predicted_rating"].cpu().numpy(), nan=3.2, posinf=5.0, neginf=1.0)
        perc_idx = preds["perception_logits"].argmax(dim=-1).cpu().numpy()
        nps_scores = np.nan_to_num(preds["nps"].cpu().numpy(), nan=5.0, posinf=10.0, neginf=0.0)
        affinities = np.nan_to_num(preds["affinity_score"].cpu().numpy(), nan=0.0, posinf=1.0, neginf=-1.0)
        retentions = (
            np.nan_to_num(preds["retention_affinity"].cpu().numpy(), nan=30.0, posinf=98.0, neginf=1.0)
            if "retention_affinity" in preds
            else cash_intents
        )

        results = []
        for idx in range(n):
            p_i = int(np.clip(perc_idx[idx], 0, len(self.perception_classes) - 1))
            p_label = self.perception_classes[p_i]
            c_int = float(np.clip(cash_intents[idx], 0.0, 100.0))
            e_int = float(np.clip(emi_intents[idx], 0.0, 100.0))
            r_val = float(np.clip(ratings[idx], 1.0, 5.0))
            nps_val = float(np.clip(nps_scores[idx], 0.0, 10.0))
            ret_val = float(np.clip(retentions[idx], 0.0, 100.0))
            fin_info = financing_details_list[idx]

            if fin_info["is_emi_applicable"] and fin_info["has_emi_advantage"]:
                blended_intent = 0.35 * c_int + 0.65 * e_int
            else:
                blended_intent = c_int
                e_int = c_int

            if blended_intent >= 60.0 and p_label != "Too Expensive":
                seg = "Promoter"
            elif blended_intent <= 30.0 or p_label == "Too Expensive":
                seg = "Detractor"
            else:
                seg = "Passive"

            results.append({
                "predicted_rating": round(r_val, 2),
                "purchase_intent": round(blended_intent, 2),
                "cash_purchase_intent": round(c_int, 2),
                "financed_purchase_intent": round(e_int, 2),
                "retention_affinity": round(ret_val, 2),
                "nps_prediction": round(nps_val, 2),
                "nps_segment": seg,
                "price_perception": p_label,
                "strain_ratio": round(float(cash_strains[idx]), 3),
                "effective_emi_strain": round(float(emi_strains[idx]), 3),
                "credit_eligibility_score": round(float(credit_scores[idx]), 2),
                "gatekeeper_friction": round(float(gatekeeper_scores[idx]), 2),
                "neural_affinity_score": round(float(affinities[idx]), 3),
                "best_financing_plan": fin_info["best_emi_plan"],
                "competitive_benchmark": benchmark_info,
                "economic_tier": sem["economic_tier"],
                "model_type": "AaruDenseMultiversalTwoTowerNet",
            })

        return results
