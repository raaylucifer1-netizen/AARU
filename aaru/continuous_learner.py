import copy
import json
import os
import tempfile
import threading
import time
from typing import Any, Dict

import numpy as np
import torch
import torch.nn as nn

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MODELS_DIR = os.path.join(BASE_DIR, "models")
BUFFER_DIR = os.path.join(BASE_DIR, "data", "replay_buffer")


class OnlineContinuousLearner:
    """
    Thread-safe Self-Learning Continuous Memory & Experience Replay Engine.
    - Clamps & normalizes numeric inputs cleanly
    - Acquires predictor.model_lock around train()/eval() transitions
    - Checks torch.isfinite(loss) and post-step weights before keeping updates
    - Rolls back cleanly if any non-finite gradient occurs
    - Atomically saves updated checkpoints to disk
    """

    _instance = None
    _lock = threading.Lock()

    def __new__(cls, *args, **kwargs):
        with cls._lock:
            if cls._instance is None:
                cls._instance = super().__new__(cls)
                cls._instance._init_engine()
            return cls._instance

    def _init_engine(self):
        os.makedirs(BUFFER_DIR, exist_ok=True)
        os.makedirs(MODELS_DIR, exist_ok=True)
        self.buffer_file = os.path.join(BUFFER_DIR, "query_experience.jsonl")
        self.stats_file = os.path.join(MODELS_DIR, "continuous_learning_stats.json")
        self.is_training_in_background = False
        self._optimizer = None

        if os.path.exists(self.stats_file):
            try:
                with open(self.stats_file, "r", encoding="utf-8") as f:
                    self.stats = json.load(f)
            except Exception:
                self.stats = {
                    "total_queries_absorbed": 0,
                    "online_gradient_updates": 0,
                    "skipped_corrupted_updates": 0,
                    "last_updated": time.time(),
                    "absorbed_concepts": [],
                    "last_loss": 0.0,
                }
        else:
            self.stats = {
                "total_queries_absorbed": 0,
                "online_gradient_updates": 0,
                "skipped_corrupted_updates": 0,
                "last_updated": time.time(),
                "absorbed_concepts": [],
                "last_loss": 0.0,
            }

    def _atomic_save_stats(self) -> None:
        fd, tmp_path = tempfile.mkstemp(prefix="cl_stats_", suffix=".json", dir=MODELS_DIR)
        try:
            with os.fdopen(fd, "w", encoding="utf-8") as f:
                json.dump(self.stats, f, indent=2)
            os.replace(tmp_path, self.stats_file)
        except Exception:
            if os.path.exists(tmp_path):
                os.remove(tmp_path)

    def _atomic_save_checkpoint(self, model: nn.Module, target_path: str) -> None:
        fd, tmp_path = tempfile.mkstemp(prefix="tt_ckpt_", suffix=".pt", dir=MODELS_DIR)
        os.close(fd)
        try:
            torch.save(model.state_dict(), tmp_path)
            os.replace(tmp_path, target_path)
        except Exception:
            if os.path.exists(tmp_path):
                os.remove(tmp_path)

    def reset_to_base_weights(self, predictor_ref: Any) -> bool:
        """Restore weights cleanly from two_tower_base_net.pt if available."""
        base_path = os.path.join(MODELS_DIR, "two_tower_base_net.pt")
        prod_path = os.path.join(MODELS_DIR, "two_tower_market_net.pt")
        if not os.path.exists(base_path):
            return False
        with predictor_ref.model_lock:
            base_state = torch.load(base_path, map_location=predictor_ref.device, weights_only=True)
            if predictor_ref.model is not None:
                predictor_ref.model.load_state_dict(base_state)
                predictor_ref.model.eval()
                self._atomic_save_checkpoint(predictor_ref.model, prod_path)
            self.stats["online_gradient_updates"] = 0
            self.stats["last_loss"] = 0.0
            self.stats["last_updated"] = time.time()
            self._atomic_save_stats()
            return True

    def record_query_experience(
        self, product: Dict[str, Any], simulation_results: Dict[str, Any], predictor_ref: Any = None
    ):
        """Record new query experience and schedule a locked online gradient update."""
        prod_name = str(product.get("name") or "Unknown")
        record = {
            "timestamp": time.time(),
            "product_name": prod_name,
            "category": str(product.get("category") or "General"),
            "price_inr": max(float(product.get("price_inr") or 1.0), 1.0),
            "description": str(product.get("description") or ""),
            "specs": product.get("specs") if isinstance(product.get("specs"), dict) else {},
            "macro_metrics": simulation_results.get("macro_quantitative_predictions", {}),
        }

        try:
            with open(self.buffer_file, "a", encoding="utf-8") as f:
                f.write(json.dumps(record, ensure_ascii=False) + "\n")
        except Exception as e:
            print(f"[ContinuousLearner] Error appending experience: {e}")

        with self._lock:
            self.stats["total_queries_absorbed"] = int(self.stats.get("total_queries_absorbed", 0)) + 1
            concepts = self.stats.setdefault("absorbed_concepts", [])
            if prod_name and prod_name not in concepts:
                concepts.append(prod_name)
                if len(concepts) > 100:
                    concepts.pop(0)
            already_running = self.is_training_in_background
            if predictor_ref and getattr(predictor_ref, "model", None) is not None and not already_running:
                self.is_training_in_background = True
            else:
                predictor_ref = None

        if predictor_ref is not None:
            t = threading.Thread(
                target=self._run_online_gradient_update,
                args=(predictor_ref, record),
                daemon=True,
            )
            t.start()

    def _run_online_gradient_update(self, predictor_ref: Any, current_record: Dict[str, Any]):
        """Execute one safeguarded gradient update under predictor.model_lock."""
        try:
            model = predictor_ref.model
            device = predictor_ref.device
            if model is None:
                return

            price = max(float(current_record.get("price_inr") or 1.0), 1.0)
            cat = str(current_record.get("category") or "General")
            p_name = str(current_record.get("product_name") or "Concept")
            desc = str(current_record.get("description") or "")
            specs = current_record.get("specs") or {}
            full_text = f"{p_name} {cat} {desc} " + " ".join(f"{k}:{v}" for k, v in specs.items())

            from .consumer_economics import ConsumerEconomicsEngine

            log_price = float(np.log1p(price))
            has_emi = 1.0 if ConsumerEconomicsEngine.is_emi_applicable_category(cat, price, p_name) else 0.0
            high_ticket = 1.0 if price >= 40000.0 else 0.0
            is_consumable = float(ConsumerEconomicsEngine.get_consumable_index(cat, p_name))
            is_luxury = 1.0 if price >= 2500.0 else 0.0
            durability = 1.0 - is_consumable
            bench_info = ConsumerEconomicsEngine.get_benchmark(cat, price, product_name=p_name)
            bench_delta = float(np.clip(bench_info["price_delta_pct"] / 100.0, -1.0, 3.0))
            entry_barrier = float(np.clip(price / 30000.0, 0.0, 1.0))

            p_num_row = np.nan_to_num(
                np.array(
                    [(log_price - 8.0) / 3.0, has_emi, high_ticket, bench_delta, is_consumable, is_luxury, durability, entry_barrier],
                    dtype=np.float32,
                ),
                nan=0.0,
                posinf=5.0,
                neginf=-5.0,
            )

            macro = current_record.get("macro_metrics") or {}
            target_cash = float(np.clip(float(macro.get("cash_purchase_intent_pct", 40.0)), 1.0, 98.0))
            target_emi = float(np.clip(float(macro.get("financed_purchase_intent_pct", target_cash)), 1.0, 98.0))
            target_rating = float(np.clip(float(macro.get("mean_predicted_rating", 3.5)), 1.0, 5.0))

            if not (np.isfinite(target_cash) and np.isfinite(target_emi) and np.isfinite(target_rating)):
                self.stats["skipped_corrupted_updates"] = int(self.stats.get("skipped_corrupted_updates", 0)) + 1
                self._atomic_save_stats()
                return

            batch_sz = 16
            with predictor_ref.model_lock:
                backup_state = copy.deepcopy(model.state_dict())
                try:
                    model.train()
                    optimizer = torch.optim.AdamW(model.parameters(), lr=3e-5, weight_decay=1e-4)
                    mse_loss = nn.MSELoss()

                    cat_idx = predictor_ref._resolve_category_idx(cat)
                    p_cat = torch.full((batch_sz,), cat_idx, dtype=torch.long, device=device)

                    p_bow_single = model.text_encoder.text_to_bow(full_text)
                    p_bow = p_bow_single.unsqueeze(0).expand(batch_sz, -1).contiguous().to(dtype=torch.float32, device=device)
                    p_num = torch.tensor(np.tile(p_num_row, (batch_sz, 1)), dtype=torch.float32, device=device)

                    u_cat = torch.zeros((batch_sz, 5), dtype=torch.long, device=device)
                    u_cat[:, 0] = torch.randint(0, model.user_tower.city_embed.num_embeddings, (batch_sz,), device=device)
                    u_cat[:, 1] = torch.randint(0, model.user_tower.state_embed.num_embeddings, (batch_sz,), device=device)
                    u_cat[:, 2] = torch.randint(0, model.user_tower.occ_embed.num_embeddings, (batch_sz,), device=device)
                    u_cat[:, 3] = torch.randint(0, model.user_tower.tech_embed.num_embeddings, (batch_sz,), device=device)
                    u_cat[:, 4] = torch.randint(0, model.user_tower.edu_embed.num_embeddings, (batch_sz,), device=device)

                    # Realistic normalized user numerical distribution matching training
                    u_num = torch.zeros((batch_sz, 20), dtype=torch.float32, device=device)
                    u_num[:, 0] = torch.normal(mean=0.0, std=0.8, size=(batch_sz,), device=device).clamp(-3.0, 3.0)
                    u_num[:, 1:3] = torch.rand((batch_sz, 2), dtype=torch.float32, device=device)
                    u_num[:, 3:] = 0.25 + 0.55 * torch.rand((batch_sz, 17), dtype=torch.float32, device=device)

                    strains = torch.zeros((batch_sz, 4), dtype=torch.float32, device=device)
                    strains[:, 0] = torch.rand(batch_sz, dtype=torch.float32, device=device) * 1.5
                    strains[:, 1] = torch.rand(batch_sz, dtype=torch.float32, device=device) * 1.2
                    strains[:, 2] = u_num[:, 1]
                    strains[:, 3] = float(bench_delta)

                    optimizer.zero_grad(set_to_none=True)
                    preds = model(u_cat, u_num, p_cat, p_bow, p_num, strains)

                    target_cash_t = torch.full_like(preds["cash_purchase_intent"], target_cash)
                    target_emi_t = torch.full_like(preds["financed_purchase_intent"], target_emi)
                    target_rating_t = torch.full_like(preds["predicted_rating"], target_rating)

                    loss = (
                        mse_loss(preds["cash_purchase_intent"] / 100.0, target_cash_t / 100.0)
                        + mse_loss(preds["financed_purchase_intent"] / 100.0, target_emi_t / 100.0)
                        + 0.5 * mse_loss(preds["predicted_rating"] / 5.0, target_rating_t / 5.0)
                    )

                    if not torch.isfinite(loss):
                        raise ValueError("Non-finite loss detected; skipping step.")

                    loss.backward()
                    torch.nn.utils.clip_grad_norm_(model.parameters(), max_norm=1.0)
                    optimizer.step()

                    # Post-step weight sanity check
                    for pname, param in model.named_parameters():
                        if not torch.isfinite(param).all():
                            raise ValueError(f"Non-finite parameter {pname} after optimizer step.")

                    loss_val = round(float(loss.item()), 4)
                    self.stats["online_gradient_updates"] = int(self.stats.get("online_gradient_updates", 0)) + 1
                    self.stats["last_updated"] = time.time()
                    self.stats["last_loss"] = loss_val
                    self._atomic_save_stats()

                    # Persist online updated checkpoint periodically (every 5 updates) atomically
                    if self.stats["online_gradient_updates"] % 5 == 0:
                        self._atomic_save_checkpoint(
                            model, os.path.join(MODELS_DIR, "two_tower_market_net.pt")
                        )
                except Exception as inner_exc:
                    model.load_state_dict(backup_state)
                    self.stats["skipped_corrupted_updates"] = (
                        int(self.stats.get("skipped_corrupted_updates", 0)) + 1
                    )
                    self._atomic_save_stats()
                    print(f"[ContinuousLearner] Rolled back update safely: {inner_exc}")
                finally:
                    model.eval()
        except Exception as exc:
            print(f"[ContinuousLearner] Error in online gradient update: {exc}")
        finally:
            with self._lock:
                self.is_training_in_background = False

    def get_learning_status(self) -> Dict[str, Any]:
        with self._lock:
            return {
                "total_queries_absorbed": int(self.stats.get("total_queries_absorbed", 0)),
                "online_gradient_updates": int(self.stats.get("online_gradient_updates", 0)),
                "skipped_corrupted_updates": int(self.stats.get("skipped_corrupted_updates", 0)),
                "is_training_active": bool(self.is_training_in_background),
                "recent_learned_concepts": list(self.stats.get("absorbed_concepts", [])[-5:]),
                "last_loss": float(self.stats.get("last_loss", 0.0)),
            }
