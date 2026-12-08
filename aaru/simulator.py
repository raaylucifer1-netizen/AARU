import json
import os
import sys
import time
from concurrent.futures import ThreadPoolExecutor
from typing import Any, Dict, List, Optional

import numpy as np
import pandas as pd

if hasattr(sys.stdout, "reconfigure"):
    try:
        sys.stdout.reconfigure(encoding="utf-8")
    except Exception:
        pass

from .consumer_economics import ConsumerEconomicsEngine
from .continuous_learner import OnlineContinuousLearner
from .focus_group import FocusGroupSimulator
from .market_dynamics import MarketDynamicsEngine
from .persona_retriever import PersonaRetriever, resolve_age_bounds
from .qualitative_agent import QualitativePersonaAgent
from .stage1_predictor import Stage1Predictor
from .web_intelligence import WebMarketIntelligence

SUGGESTED_CATEGORIES = [
    "Consumer Electronics",
    "Smart Wearables",
    "Electric Vehicles",
    "FMCG & Food",
    "Apparel & Fashion",
    "Personal Care & Skincare",
    "Health & Wellness",
    "Home & Kitchen Appliances",
    "EdTech & Courses",
    "Fintech & UPI",
    "On-Demand Services",
    "Automotive",
    "Luxury Real Estate",
    "Software & SaaS",
]

SUPPORTED_CATEGORIES = SUGGESTED_CATEGORIES

METRO_CITIES = {"mumbai", "delhi", "new delhi", "bengaluru", "bangalore", "hyderabad", "chennai", "kolkata"}
TIER1_CITIES = {"pune", "ahmedabad", "gurugram", "noida", "jaipur", "chandigarh", "surat", "kochi"}
TIER2_CITIES = {"indore", "bhopal", "lucknow", "patna", "nagpur", "coimbatore", "visakhapatnam", "vadodara", "kanpur", "varanasi", "agra"}


def _classify_city_tier(city_name: str) -> str:
    c = str(city_name or "").strip().lower()
    if c in METRO_CITIES:
        return "Metro"
    if c in TIER1_CITIES:
        return "Tier-1"
    if c in TIER2_CITIES:
        return "Tier-2"
    return "Tier-3"


def _classify_age_cohort(age_val: Any) -> str:
    try:
        a = int(float(age_val))
    except Exception:
        a = 30
    if a <= 24:
        return "18-24 Gen-Z"
    if a <= 34:
        return "25-34 Young Adults"
    if a <= 44:
        return "35-44 Prime Earner"
    return "45+ Mature"


def _classify_income_segment(inc_val: Any) -> str:
    try:
        inc = float(inc_val)
    except Exception:
        inc = 500000.0
    if inc < 400000.0:
        return "Mass (<₹4L/yr)"
    if inc <= 1200000.0:
        return "Middle (₹4L-₹12L/yr)"
    return "Affluent (>₹12L/yr)"


class UniversalMarketSimulator:
    """
    Enterprise Universal AI Market Simulator for AARU India.
    Implements all 5 Pillars of Market Intelligence with deterministic fallbacks:
    - Pillar 1: Dual-Mode Financing (Cash vs EMI Intent), Benchmarks, Gatekeepers.
    - Pillar 2: Two-Tower Neural Network Embeddings (AaruTwoTowerNet).
    - Pillar 3: Temporal Bass Diffusion 24-Month Adoption S-Curve.
    - Pillar 4: Omnichannel GTM Distribution & Payment Mix Recommendation.
    - Pillar 5: Revenue Maximization Frontier (P * Q Price Optimization).
    """

    def __init__(self, sample_size: int = 50000):
        self.sample_size = sample_size
        self.retriever = PersonaRetriever()
        self.predictor = Stage1Predictor()
        self.web_intelligence = WebMarketIntelligence()

    def _compute_demographic_breakdown(
        self, personas: List[Dict[str, Any]], blended_intents: List[float], ratings: List[float]
    ) -> Dict[str, Any]:
        tier_buckets: Dict[str, List[float]] = {}
        age_buckets: Dict[str, List[float]] = {}
        income_buckets: Dict[str, List[float]] = {}
        state_map: Dict[str, Dict[str, float]] = {}

        for idx, pers in enumerate(personas):
            intent = float(blended_intents[idx])
            rating = float(ratings[idx])

            tier = _classify_city_tier(pers.get("city", ""))
            tier_buckets.setdefault(tier, []).append(intent)

            age_grp = _classify_age_cohort(pers.get("age", 30))
            age_buckets.setdefault(age_grp, []).append(intent)

            inc_grp = _classify_income_segment(pers.get("income_inr", 500000))
            income_buckets.setdefault(inc_grp, []).append(intent)

            st = str(pers.get("state") or "Unknown")
            entry = state_map.setdefault(st, {"count": 0.0, "intent_sum": 0.0, "rating_sum": 0.0})
            entry["count"] += 1.0
            entry["intent_sum"] += intent
            entry["rating_sum"] += rating

        def _summarize(buckets: Dict[str, List[float]]) -> List[Dict[str, Any]]:
            out = []
            for label, vals in buckets.items():
                out.append({
                    "segment": label,
                    "sample_count": len(vals),
                    "adoption_pct": round(float(np.mean(vals)), 2),
                })
            return sorted(out, key=lambda x: x["adoption_pct"], reverse=True)

        top_states = []
        for st, data in sorted(
            state_map.items(),
            key=lambda x: x[1]["intent_sum"] / max(x[1]["count"], 1.0),
            reverse=True,
        ):
            cnt = max(data["count"], 1.0)
            top_states.append({
                "state": st,
                "sample_profiles": int(data["count"]),
                "purchase_intent": round(data["intent_sum"] / cnt, 2),
                "average_rating": round(data["rating_sum"] / cnt, 2),
            })

        return {
            "city_tiers": _summarize(tier_buckets),
            "age_cohorts": _summarize(age_buckets),
            "income_segments": _summarize(income_buckets),
            "top_states": top_states[:10],
        }

    def _init_cohort_accumulators(self) -> Dict[str, Any]:
        return {
            "tiers": {},
            "ages": {},
            "incomes": {},
            "states": {},
        }

    def _update_cohort_accumulators(
        self,
        acc: Dict[str, Any],
        df_chunk: pd.DataFrame,
        intents: np.ndarray,
        ratings: np.ndarray,
    ) -> None:
        """Vectorized demographic bucket accumulation over 50k-row chunks."""
        n = len(df_chunk)
        cities = df_chunk["city"].fillna("").astype(str).str.strip().str.lower() if "city" in df_chunk else pd.Series([""] * n)
        tier_series = np.where(
            cities.isin(METRO_CITIES),
            "Metro",
            np.where(
                cities.isin(TIER1_CITIES),
                "Tier-1",
                np.where(cities.isin(TIER2_CITIES), "Tier-2", "Tier-3"),
            ),
        )

        ages = pd.to_numeric(df_chunk["age"] if "age" in df_chunk else pd.Series(30, index=df_chunk.index), errors="coerce").fillna(30).to_numpy(dtype=np.float64)
        age_series = np.where(
            ages <= 24,
            "18-24 Gen-Z",
            np.where(ages <= 34, "25-34 Young Adults", np.where(ages <= 44, "35-44 Prime Earner", "45+ Mature")),
        )

        incomes = pd.to_numeric(df_chunk["income_inr"] if "income_inr" in df_chunk else pd.Series(500000, index=df_chunk.index), errors="coerce").fillna(500000).to_numpy(dtype=np.float64)
        inc_series = np.where(
            incomes < 400000.0,
            "Mass (<₹4L/yr)",
            np.where(incomes <= 1200000.0, "Middle (₹4L-₹12L/yr)", "Affluent (>₹12L/yr)"),
        )

        states = (df_chunk["state"] if "state" in df_chunk else pd.Series(["Unknown"] * n, index=df_chunk.index)).fillna("Unknown").astype(str).to_numpy()

        tmp = pd.DataFrame({
            "tier": tier_series,
            "age_grp": age_series,
            "inc_grp": inc_series,
            "state": states,
            "intent": intents,
            "rating": ratings,
        })

        for col, target_key in (("tier", "tiers"), ("age_grp", "ages"), ("inc_grp", "incomes")):
            grp = tmp.groupby(col, sort=False)["intent"].agg(["count", "sum"])
            bucket = acc[target_key]
            for label, row in grp.iterrows():
                cur = bucket.setdefault(str(label), [0, 0.0])
                cur[0] += int(row["count"])
                cur[1] += float(row["sum"])

        st_grp = tmp.groupby("state", sort=False).agg(
            count=("intent", "count"),
            intent_sum=("intent", "sum"),
            rating_sum=("rating", "sum"),
        )
        st_bucket = acc["states"]
        for st, row in st_grp.iterrows():
            cur = st_bucket.setdefault(str(st), [0, 0.0, 0.0])
            cur[0] += int(row["count"])
            cur[1] += float(row["intent_sum"])
            cur[2] += float(row["rating_sum"])

    def _finalize_demographic_breakdown(self, acc: Dict[str, Any]) -> Dict[str, Any]:
        def _summarize(bucket: Dict[str, List[Any]]) -> List[Dict[str, Any]]:
            out = []
            for label, (cnt, isum) in bucket.items():
                c = max(int(cnt), 1)
                out.append({
                    "segment": label,
                    "sample_count": int(cnt),
                    "adoption_pct": round(float(isum / c), 2),
                })
            return sorted(out, key=lambda x: x["adoption_pct"], reverse=True)

        total_profiles = sum(int(v[0]) for v in acc["states"].values())
        min_state_n = max(10, int(total_profiles * 0.015)) if total_profiles >= 1000 else 1
        eligible_states = [kv for kv in acc["states"].items() if kv[1][0] >= min_state_n]
        ranked_states = eligible_states if len(eligible_states) >= 6 else list(acc["states"].items())

        top_states = []
        for st, (cnt, isum, rsum) in sorted(
            ranked_states,
            key=lambda kv: kv[1][1] / max(kv[1][0], 1),
            reverse=True,
        ):
            c = max(int(cnt), 1)
            top_states.append({
                "state": st,
                "sample_profiles": int(cnt),
                "purchase_intent": round(float(isum / c), 2),
                "average_rating": round(float(rsum / c), 2),
            })

        return {
            "city_tiers": _summarize(acc["tiers"]),
            "age_cohorts": _summarize(acc["ages"]),
            "income_segments": _summarize(acc["incomes"]),
            "top_states": top_states[:10],
        }

    def run_simulation(
        self,
        product_name: str,
        category: str,
        price_inr: float,
        novelty: str = "Incremental Upgrade",
        description: str = "",
        key_specs: Optional[Dict[str, Any]] = None,
        custom_price_points: Optional[List[float]] = None,
        target_age_group: Optional[str] = "all",
        target_age_min: Optional[int] = None,
        target_age_max: Optional[int] = None,
        randomize_cohort: bool = True,
        industry: str = "",
        sales_channels: Optional[List[str]] = None,
    ) -> Dict[str, Any]:
        t0 = time.time()
        price = max(float(price_inr or 1.0), 1.0)
        min_age, max_age, age_label = resolve_age_bounds(
            target_age_group=target_age_group,
            min_age=target_age_min,
            max_age=target_age_max,
        )
        run_seed = int(np.random.default_rng().integers(1, 2_000_000_000)) if randomize_cohort else 42

        product_dict = {
            "name": str(product_name or "Untitled Concept"),
            "category": str(category or "General"),
            "industry": str(industry or ""),
            "price_inr": price,
            "novelty": str(novelty or "Incremental Upgrade"),
            "description": str(description or ""),
            "specs": key_specs or {},
            "sales_channels": sales_channels or [],
            "target_age_group": age_label,
            "target_age_min": min_age,
            "target_age_max": max_age,
        }

        # Run live competitor web research + age/seed-matched exemplars concurrently
        exemplars = self.retriever.get_exemplars(
            min_age=min_age,
            max_age=max_age,
            randomize=randomize_cohort,
            seed=run_seed,
        )
        exemplar_items = [(role, pers) for role, pers in exemplars.items() if pers]
        fg_sim = FocusGroupSimulator([pers for _, pers in exemplar_items], predictor=self.predictor)

        def _eval_exemplar(item):
            role, pers = item
            agent = QualitativePersonaAgent(pers, self.predictor)
            rev = agent.evaluate_product(product_dict)
            rev["exemplar_role"] = role
            return rev

        with ThreadPoolExecutor(max_workers=4) as pool:
            f_intel = pool.submit(
                self.web_intelligence.extract_market_insights, product_name, category, None, price
            )
            f_fg = pool.submit(fg_sim.run_discussion, product_dict, None, True)
            f_revs = list(pool.map(_eval_exemplar, exemplar_items))
            competitor_intel = f_intel.result()
            fg_result = f_fg.result()
            qualitative_reviews = f_revs

        benchmark_info = ConsumerEconomicsEngine.get_benchmark(
            category,
            price,
            product_name=str(product_name or "Untitled Concept"),
            live_market_median=competitor_intel.get("estimated_market_median_price_inr"),
            live_competitors=competitor_intel.get("competitors_identified"),
        )
        # Anchor the benchmark median & competitors onto product_dict so price-curve sweeps
        # compare every candidate price against the exact same competitive market anchor.
        product_dict["live_market_median"] = float(benchmark_info.get("benchmark_price_inr") or price)
        product_dict["live_competitors"] = competitor_intel.get("competitors_identified") or []

        # Chunked streaming execution supporting 1,000 up to all 14,700,000 (1.47 Cr) personas
        total_n = 0
        sum_rating = 0.0
        sum_intent = 0.0
        sum_intent_sq = 0.0
        sum_cash_intent = 0.0
        sum_emi_intent = 0.0
        sum_affinity = 0.0
        promoters_cnt = 0
        passives_cnt = 0
        detractors_cnt = 0
        great_val_cnt = 0.0
        fair_cnt = 0.0
        too_exp_cnt = 0.0
        star_counts = np.zeros(5, dtype=np.int64)
        high_intent_buyers_cnt = 0
        acc = self._init_cohort_accumulators()
        sens_chunks: List[pd.DataFrame] = []
        sens_rows_collected = 0
        max_sens_rows = 4000
        model_params_count = 0

        for df_chunk in self.retriever.iter_simulation_batches(
            cohort_size=self.sample_size,
            vectors_per_chunk=25,
            min_age=min_age,
            max_age=max_age,
            product_context=product_dict,
            randomize=randomize_cohort,
            seed=run_seed,
        ):
            vec = self.predictor.predict_dataframe_vectorized(
                df_chunk, product_dict, benchmark_info=benchmark_info
            )
            cnt = vec.get("count", 0)
            if cnt == 0:
                continue

            if model_params_count == 0:
                model_params_count = int(vec.get("model_params_count", 0))

            intents = vec["purchase_intent"]
            c_ints = vec["cash_purchase_intent"]
            e_ints = vec["financed_purchase_intent"]
            ratings = vec["predicted_rating"]
            p_idx = vec["perc_idx"]
            p_probs = vec.get("perc_probs")
            affs = vec["neural_affinity_score"]

            total_n += cnt
            sum_rating += float(np.sum(ratings))
            sum_intent += float(np.sum(intents))
            sum_intent_sq += float(np.sum(intents * intents))
            sum_cash_intent += float(np.sum(c_ints))
            sum_emi_intent += float(np.sum(e_ints))
            sum_affinity += float(np.sum(affs))
            high_intent_buyers_cnt += int(np.sum(intents >= 50.0))

            # Price perception: 0=Great Value, 1=Fair, 2=Too Expensive
            gv_mask = p_idx == 0
            fair_mask = p_idx == 1
            te_mask = p_idx == 2
            if p_probs is not None and len(p_probs) == cnt:
                great_val_cnt += float(np.sum(p_probs[:, 0]))
                fair_cnt += float(np.sum(p_probs[:, 1]))
                too_exp_cnt += float(np.sum(p_probs[:, 2]))
            else:
                great_val_cnt += float(np.sum(gv_mask))
                fair_cnt += float(np.sum(fair_mask))
                too_exp_cnt += float(np.sum(te_mask))

            prom_mask = (intents >= 60.0) & (~te_mask)
            detr_mask = (intents <= 30.0) | te_mask
            pass_mask = (~prom_mask) & (~detr_mask)
            promoters_cnt += int(np.sum(prom_mask))
            detractors_cnt += int(np.sum(detr_mask))
            passives_cnt += int(np.sum(pass_mask))

            stars_rounded = np.clip(np.rint(ratings).astype(np.int64), 1, 5)
            star_counts += np.bincount(stars_rounded - 1, minlength=5)

            self._update_cohort_accumulators(acc, df_chunk, intents, ratings)

            if sens_rows_collected < max_sens_rows:
                take_n = min(len(df_chunk), 400 if self.sample_size > 50000 else max_sens_rows - sens_rows_collected)
                if take_n > 0:
                    sens_chunks.append(df_chunk.iloc[:take_n])
                    sens_rows_collected += take_n

        # Fallback safeguard only if parquet shards were completely empty
        if total_n == 0:
            fallback_df = pd.DataFrame(list(exemplars.values()))
            vec = self.predictor.predict_dataframe_vectorized(fallback_df, product_dict, benchmark_info=benchmark_info)
            total_n = max(int(vec.get("count", 0)), 1)
            intents = vec["purchase_intent"]
            ratings = vec["predicted_rating"]
            sum_rating = float(np.sum(ratings))
            sum_intent = float(np.sum(intents))
            sum_intent_sq = float(np.sum(intents * intents))
            sum_cash_intent = float(np.sum(vec["cash_purchase_intent"]))
            sum_emi_intent = float(np.sum(vec["financed_purchase_intent"]))
            sum_affinity = float(np.sum(vec["neural_affinity_score"]))
            high_intent_buyers_cnt = int(np.sum(intents >= 50.0))
            self._update_cohort_accumulators(acc, fallback_df, intents, ratings)
            sens_chunks = [fallback_df]

        sens_df = pd.concat(sens_chunks, ignore_index=True) if sens_chunks else pd.DataFrame()
        n_denom = float(max(total_n, 1))

        mean_rating = round(sum_rating / n_denom, 2)
        mean_intent = round(sum_intent / n_denom, 2)
        mean_cash_intent = round(sum_cash_intent / n_denom, 2)
        mean_emi_intent = round(sum_emi_intent / n_denom, 2)
        mean_affinity = round(sum_affinity / n_denom, 3)
        adopting_consumers_count = int(round(total_n * (mean_intent / 100.0)))

        variance = max(0.0, (sum_intent_sq / n_denom) - (mean_intent * mean_intent))
        intent_std = float(np.sqrt(variance)) if total_n > 1 else 8.0
        ci_half = round(max(0.2, min(12.0, 1.96 * intent_std / np.sqrt(n_denom) + (1.2 if total_n < 20000 else 0.15))), 1)

        promoters = promoters_cnt / n_denom * 100.0
        passives = passives_cnt / n_denom * 100.0
        detractors = detractors_cnt / n_denom * 100.0
        net_nps = round(promoters - detractors, 1)

        fair_pct = round(fair_cnt / n_denom * 100.0, 1)
        great_val_pct = round(great_val_cnt / n_denom * 100.0, 1)
        too_exp_pct = round(too_exp_cnt / n_denom * 100.0, 1)

        star_dist = {
            f"{star}_star": round(float(star_counts[star - 1]) / n_denom * 100.0, 2)
            for star in range(1, 6)
        }

        revenue_frontier = MarketDynamicsEngine.calculate_revenue_frontier(
            self.predictor, sens_df, product_dict, custom_price_points=custom_price_points
        )
        bass_diffusion = MarketDynamicsEngine.simulate_temporal_adoption(
            mean_intent, novelty, category, nps_score=net_nps
        )
        gtm_strategy = MarketDynamicsEngine.recommend_gtm_strategy(sens_df, product_dict)
        demographic_breakdown = self._finalize_demographic_breakdown(acc)

        macro_dict = {
            "mean_predicted_rating": mean_rating,
            "star_rating_distribution": star_dist,
            "blended_purchase_intent_pct": mean_intent,
            "adopting_consumers_count": adopting_consumers_count,
            "high_intent_consumers_count": high_intent_buyers_cnt,
            "cash_purchase_intent_pct": mean_cash_intent,
            "financed_purchase_intent_pct": mean_emi_intent,
            "financing_lift_pct": round(max(mean_emi_intent - mean_cash_intent, 0.0), 2),
            "neural_affinity_score": mean_affinity,
            "nps": {
                "score": net_nps,
                "promoters_pct": round(promoters, 1),
                "passives_pct": round(passives, 1),
                "detractors_pct": round(detractors, 1),
            },
            "price_perception": {
                "fair_pct": fair_pct,
                "great_value_pct": great_val_pct,
                "too_expensive_pct": too_exp_pct,
            },
        }

        shards_count = self.retriever.shard_count() or 98
        top_tier_seg = demographic_breakdown["city_tiers"][0] if demographic_breakdown["city_tiers"] else {"segment": "Metro", "adoption_pct": mean_intent}
        top_inc_seg = demographic_breakdown["income_segments"][0] if demographic_breakdown["income_segments"] else {"segment": "Middle", "adoption_pct": mean_intent}
        top_state_seg = demographic_breakdown["top_states"][0] if demographic_breakdown["top_states"] else {"state": "Maharashtra", "purchase_intent": mean_intent}

        grounded_metrics = {
            "personas_evaluated": total_n,
            "adopting_consumers_count": adopting_consumers_count,
            "high_intent_consumers_count": high_intent_buyers_cnt,
            "cohort_adoption_pct": mean_intent,
            "mean_predicted_rating": mean_rating,
            "nps_score": net_nps,
            "optimal_price_inr": float(revenue_frontier.get("optimal_revenue_launch_price_inr", price)),
            "volume_penetration_price_inr": float(revenue_frontier.get("optimal_volume_penetration_price_inr", price)),
            "top_city_tier": top_tier_seg,
            "top_income_segment": top_inc_seg,
            "top_state": top_state_seg,
        }

        brutal_reality = self.web_intelligence.generate_brutal_reality_check(
            product=product_dict,
            macro_metrics=macro_dict,
            revenue_frontier=revenue_frontier,
            gtm_strategy=gtm_strategy,
            competitor_intel=competitor_intel,
            grounded_metrics=grounded_metrics,
        )

        total_time = round(time.time() - t0, 2)
        if model_params_count == 0 and getattr(self.predictor, "model", None) is not None:
            model_params_count = sum(p.numel() for p in self.predictor.model.parameters())
        model_checkpoint_label = f"Two-Tower v2 ({model_params_count:,} params)"
        data_source_label = f"{shards_count} DuckDB Parquet Shards (1.47 Cr Pool)"

        # Strict Structured Report Synthesis (Zero Null / Missing Sections)
        if mean_intent >= 58.0 and net_nps >= 10.0:
            go_no_go = "GO — Strong Commercial Viability"
        elif mean_intent >= 38.0:
            go_no_go = "CONDITIONAL GO — Optimize Pricing & Channel Mix"
        else:
            go_no_go = "PIVOT / REPRICE — High Adoption Friction"

        opt_price = float(revenue_frontier.get("optimal_revenue_launch_price_inr", price))
        vol_price = float(revenue_frontier.get("optimal_volume_penetration_price_inr", price))
        elasticity_ep = float(revenue_frontier.get("local_price_elasticity_ep", -0.8))

        friction_points = [
            {
                "title": str(f.get("flaw_title", "Adoption Barrier")),
                "severity": str(f.get("severity", "MEDIUM")),
                "detail": str(f.get("brutal_truth", "")),
            }
            for f in (brutal_reality.get("brutal_flaws_and_risks") or [])
        ] or [
            {
                "title": "Price-to-Value Discovery Barrier",
                "severity": "MEDIUM",
                "detail": f"Consumers evaluate ₹{price:,.0f} against incumbent benchmarks before first trial.",
            }
        ]

        actionable_recs = [
            str(f.get("actionable_fix"))
            for f in (brutal_reality.get("brutal_flaws_and_risks") or [])
            if f.get("actionable_fix")
        ] or [
            f"Anchor launch pricing near the revenue-maximizing sweet spot of ₹{opt_price:,.0f}.",
            f"Prioritize {gtm_strategy.get('primary_acquisition_driver', 'D2C trial packs')} for initial velocity.",
        ]

        executive_summary = {
            "go_no_go_verdict": go_no_go,
            "adoption_score_pct": mean_intent,
            "personas_evaluated": total_n,
            "adopting_consumers_count": adopting_consumers_count,
            "confidence_interval_pct": [
                round(max(0.0, mean_intent - ci_half), 1),
                round(min(100.0, mean_intent + ci_half), 1),
            ],
            "primary_market_verdict": str(
                brutal_reality.get("summary_verdict") or go_no_go
            ),
            "mean_predicted_rating": mean_rating,
            "nps_score": net_nps,
            "neural_affinity_score": mean_affinity,
            "summary_narrative": str(
                brutal_reality.get("executive_memo_from_ai") or brutal_reality.get("summary_verdict")
            ),
        }

        price_elasticity_curve = {
            "current_price_inr": price,
            "optimal_price_inr": opt_price,
            "volume_penetration_price_inr": vol_price,
            "local_price_elasticity": elasticity_ep,
            "elasticity_verdict": str(revenue_frontier.get("elasticity_verdict", "Moderate Elasticity")),
            "margin_vs_volume_tradeoff": (
                f"Launching at ₹{opt_price:,.0f} maximizes gross revenue (P×Q), whereas ₹{vol_price:,.0f} maximizes unit adoption volume."
            ),
            "curve_points": revenue_frontier.get("revenue_frontier_curve", []),
        }

        top_channels = sorted(
            (gtm_strategy.get("optimal_distribution_channels") or {}).items(),
            key=lambda kv: kv[1],
            reverse=True,
        )
        lead_channel = top_channels[0][0] if top_channels else "Direct Digital & Marketplace"

        five_pillar_analysis = {
            "pillar_1_market_adoption": (
                f"{mean_intent:.1f}% blended purchase intent ({adopting_consumers_count:,} projected adopters out of {total_n:,} Indian personas; "
                f"{mean_rating:.2f}/5 rating); 24-month ceiling projected at {bass_diffusion.get('ultimate_market_ceiling_pct', mean_intent)}% peaking around month {bass_diffusion.get('peak_growth_month', 6)}."
            ),
            "pillar_2_price_sensitivity": (
                f"Fair price acceptance {fair_pct:.1f}% (Great Value {great_val_pct:.1f}%, Too Expensive {too_exp_pct:.1f}%). "
                f"Local price elasticity Ep = {elasticity_ep:.2f}; optimal revenue frontier at ₹{opt_price:,.0f}."
            ),
            "pillar_3_competitive_positioning": (
                f"{brutal_reality.get('standing_vs_competitors', 'Benchmark Parity')} against {', '.join((competitor_intel.get('competitors_identified') or ['Category Incumbents'])[:4])}."
            ),
            "pillar_4_channel_launch_strategy": (
                f"Lead channel: {lead_channel}. Strongest regional resonance in {top_tier_seg.get('segment', 'Metro')} cities ({top_tier_seg.get('adoption_pct', mean_intent)}% intent) and {top_state_seg.get('state', 'India')} ({top_state_seg.get('purchase_intent', mean_intent)}%). Driver: {gtm_strategy.get('primary_acquisition_driver', 'Targeted D2C Discovery')}."
            ),
            "pillar_5_risks_and_mitigation": (
                f"Top risk: {friction_points[0]['title']}. Mitigation: {actionable_recs[0]}"
            ),
        }

        consumer_friction_and_actions = {
            "friction_points": friction_points,
            "actionable_recommendations": actionable_recs,
            "exemplar_reviews": qualitative_reviews,
            "focus_group_synthesis": {
                "consensus": fg_result.get("key_consensus_findings", []),
                "divergence": fg_result.get("key_points_of_divergence", []),
            },
        }

        simulation_output = {
            "simulation_id": f"SIM-{int(time.time())}",
            "product": product_dict,
            "target_age_group": age_label,
            "target_age_range": [min_age, max_age],
            "sampling_seed": run_seed,
            "randomized_cohort": bool(randomize_cohort),
            "simulation_runtime_sec": total_time,
            "execution_time_seconds": total_time,
            "evaluated_sample_size": total_n,
            "personas_evaluated": total_n,
            "adopting_consumers_count": adopting_consumers_count,
            "model_checkpoint": model_checkpoint_label,
            "data_source": data_source_label,
            # Strict Structured Report Sections
            "executive_summary": executive_summary,
            "price_elasticity_curve": price_elasticity_curve,
            "demographic_breakdown": demographic_breakdown,
            "five_pillar_analysis": five_pillar_analysis,
            "consumer_friction_and_actions": consumer_friction_and_actions,
            # Complete Legacy / Raw Telemetry Keys Preserved
            "macro_quantitative_predictions": macro_dict,
            "competitive_benchmarking": benchmark_info,
            "revenue_optimization_frontier": revenue_frontier,
            "temporal_bass_diffusion": bass_diffusion,
            "gtm_distribution_strategy": gtm_strategy,
            "geographic_interest_ranking": demographic_breakdown["top_states"],
            "qualitative_exemplar_reviews": qualitative_reviews,
            "synthetic_focus_group": fg_result,
            "live_competitor_intelligence": competitor_intel,
            "brutal_reality_check": brutal_reality,
            "continuous_learning_status": OnlineContinuousLearner().get_learning_status(),
        }

        OnlineContinuousLearner().record_query_experience(product_dict, simulation_output, self.predictor)

        safe_name = "".join(c if c.isalnum() else "_" for c in product_name.lower())
        base_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
        results_dir = os.path.join(base_dir, "results")
        out_path = os.path.join(results_dir, f"{safe_name}_simulation.json")
        try:
            os.makedirs(results_dir, exist_ok=True)
            with open(out_path, "w", encoding="utf-8") as f:
                json.dump(simulation_output, f, indent=2, ensure_ascii=False)
        except OSError:
            pass

        return simulation_output
