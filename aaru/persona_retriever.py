import glob
import os
import random
import threading
from typing import Optional, Dict, Any, List, Iterator, Tuple

import duckdb
import numpy as np
import pandas as pd

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PARQUET_GLOB = os.path.join(BASE_DIR, "data", "parquet", "personas_part_*.parquet").replace("\\", "/")

SIMULATION_SELECT_COLS = (
    "persona_id, age, city, state, occupation, education, income_inr, "
    "technology_adoption, online_shopping_pct, health_consciousness, "
    "price_sensitivity, risk_taking, impulse_buying, discount_preference, "
    "premium_preference, openness, conscientiousness, extraversion, "
    "agreeableness, neuroticism, confidence, optimism, patience, curiosity, practicality"
)

PERSONA_SELECT_COLS = (
    "persona_id, age, gender, city, state, occupation, education, income_inr, language, "
    "marital_status, children, lifestyle, shopping_frequency, technology_adoption, "
    "online_shopping_pct, offline_shopping_pct, payment_method, vehicle, health_consciousness, "
    "food_preference, political_interest, social_media_usage, brand_loyalty, price_sensitivity, "
    "risk_taking, impulse_buying, discount_preference, premium_preference, preferred_brand, "
    "communication_style, response_length, openness, conscientiousness, extraversion, "
    "agreeableness, neuroticism, confidence, optimism, patience, curiosity, practicality, "
    "emotional_score, trust_in_online_reviews, influencer_susceptibility"
)

AGE_GROUP_RANGES: Dict[str, Tuple[Optional[int], Optional[int]]] = {
    "all": (None, None),
    "18-24": (18, 24),
    "25-34": (25, 34),
    "35-44": (35, 44),
    "45+": (45, None),
    "18-34": (18, 34),
    "25-44": (25, 44),
}


def resolve_age_bounds(
    target_age_group: Optional[str] = None,
    min_age: Optional[int] = None,
    max_age: Optional[int] = None,
) -> Tuple[Optional[int], Optional[int], str]:
    """Normalize target age group key or explicit bounds into (min_age, max_age, label)."""
    if min_age is not None or max_age is not None:
        lo = int(min_age) if min_age is not None else None
        hi = int(max_age) if max_age is not None else None
        lbl = f"{lo or 18}-{hi or '65+'}"
        return lo, hi, str(target_age_group or lbl)

    key = str(target_age_group or "all").strip().lower()
    if key in AGE_GROUP_RANGES:
        lo, hi = AGE_GROUP_RANGES[key]
        return lo, hi, key
    return None, None, "all"


def _compute_context_match_weights(
    df: pd.DataFrame,
    product_context: Optional[Dict[str, Any]],
) -> np.ndarray:
    """
    Compute smooth positive relevance weights [0.25 .. 2.5] from product attributes
    (price bracket, category domain, sales channels) so candidate sampling matches
    likely addressable buyers without removing skeptic/edge personas.
    """
    n = len(df)
    weights = np.ones(n, dtype=np.float64)
    if not product_context or n == 0:
        return weights

    price = float(product_context.get("price_inr") or 499.0)
    cat_blob = (
        f"{product_context.get('name', '')} {product_context.get('category', '')} "
        f"{product_context.get('industry', '')} {product_context.get('description', '')}"
    ).lower()
    channels = product_context.get("sales_channels") or []
    ch_blob = " ".join(str(c).lower() for c in channels) if isinstance(channels, list) else str(channels).lower()

    incomes = pd.to_numeric(df["income_inr"], errors="coerce").fillna(500000).to_numpy(dtype=np.float64)
    online_pct = pd.to_numeric(df["online_shopping_pct"], errors="coerce").fillna(50).to_numpy(dtype=np.float64) / 100.0
    health = pd.to_numeric(df["health_consciousness"], errors="coerce").fillna(50).to_numpy(dtype=np.float64) / 100.0
    prem = pd.to_numeric(df["premium_preference"], errors="coerce").fillna(50).to_numpy(dtype=np.float64) / 100.0
    tech_str = df["technology_adoption"].fillna("").astype(str)
    tech = np.where(
        tech_str.str.contains("Early Adopter", regex=False).to_numpy(),
        1.0,
        np.where(tech_str.str.contains("Early Majority", regex=False).to_numpy(), 0.65, 0.35),
    )

    if any(k in ch_blob for k in ("online", "d2c", "quick", "marketplace", "amazon", "flipkart", "app")):
        weights *= 0.70 + 0.65 * np.clip(online_pct, 0.0, 1.0)
    if any(k in cat_blob for k in ("health", "wellness", "protein", "ayurved", "nutrition", "vitamin", "fitness")):
        weights *= 0.72 + 0.65 * np.clip(health, 0.0, 1.0)
    if any(k in cat_blob for k in ("tech", "saas", "software", "smart", "electric", "ev", "ai", "electronics")):
        weights *= 0.72 + 0.60 * tech
    if price >= 15000.0:
        inc_fit = np.clip((np.log1p(incomes) - 12.2) / 2.2, 0.15, 1.35)
        weights *= 0.60 + 0.60 * inc_fit + 0.25 * prem
    elif price >= 1200.0:
        weights *= 0.80 + 0.35 * prem

    return np.clip(weights, 0.25, 2.5)


class PersonaRetriever:
    """
    Thread-safe DuckDB persona retrieval engine over 98 Parquet shards (1.47Cr personas).
    Supports age-targeted filtering, fresh randomized per-run sampling, and contextual product matching.
    """

    def __init__(self, parquet_path: str = PARQUET_GLOB):
        self.parquet_path = parquet_path
        self.con = duckdb.connect()
        self._cursor_lock = threading.Lock()
        self._total_rows_cache: Optional[int] = None
        self._rng = random.SystemRandom()

    def shard_count(self) -> int:
        return len(glob.glob(self.parquet_path))

    def total_profiles_count(self, min_age: Optional[int] = None, max_age: Optional[int] = None) -> int:
        """Return total persona row count (cached when unfiltered)."""
        if min_age is None and max_age is None and self._total_rows_cache is not None:
            return self._total_rows_cache

        conds: List[str] = []
        params: List[Any] = [self.parquet_path]
        if min_age is not None:
            conds.append("age >= ?")
            params.append(int(min_age))
        if max_age is not None:
            conds.append("age <= ?")
            params.append(int(max_age))
        where_sql = f"WHERE {' AND '.join(conds)}" if conds else ""

        with self._cursor_lock:
            cur = self.con.cursor()
            try:
                row = cur.execute(f"SELECT COUNT(*) FROM read_parquet(?) {where_sql}", params).fetchone()
                cnt = int(row[0]) if row else 14700000
                if min_age is None and max_age is None:
                    self._total_rows_cache = cnt
                return cnt
            finally:
                cur.close()

    def iter_simulation_batches(
        self,
        cohort_size: int = 10000,
        vectors_per_chunk: int = 25,
        min_age: Optional[int] = None,
        max_age: Optional[int] = None,
        product_context: Optional[Dict[str, Any]] = None,
        randomize: bool = True,
        seed: Optional[int] = None,
    ) -> Iterator[pd.DataFrame]:
        """
        Stream age-targeted and contextually matched randomized persona batches from DuckDB.
        When randomize=True (default), draws a fresh entropy seed every run so repeated runs
        evaluate distinct real consumers across the 1.47 Crore pool.
        """
        use_seed = int(seed) if seed is not None else (self._rng.randint(1, 2_000_000_000) if randomize else 42)
        total_available = self.total_profiles_count(min_age=min_age, max_age=max_age)
        if total_available <= 0:
            return

        target = min(max(int(cohort_size), 1), total_available)

        conds: List[str] = []
        params: List[Any] = [self.parquet_path]
        if min_age is not None:
            conds.append("age >= ?")
            params.append(int(min_age))
        if max_age is not None:
            conds.append("age <= ?")
            params.append(int(max_age))
        where_sql = f"WHERE {' AND '.join(conds)}" if conds else ""

        # For cohorts <= 250k with product context, pull a slightly wider fresh random candidate pool
        # and run Gumbel weighted sampling without replacement so personas vary every run while
        # aligning naturally with target age, channel, and category context.
        use_weighted_context = bool(product_context) and target <= 250000 and total_available > target
        pull_target = min(total_available, int(round(target * 1.45))) if use_weighted_context else target

        base_subquery = f"SELECT {SIMULATION_SELECT_COLS} FROM read_parquet(?) {where_sql}"
        if pull_target >= total_available:
            sql = base_subquery
        elif pull_target <= 1000000:
            sql = f"SELECT * FROM ({base_subquery}) t USING SAMPLE reservoir({int(pull_target)} ROWS) REPEATABLE ({use_seed})"
        else:
            pct = min(99.9, round((pull_target / max(total_available, 1)) * 108.0, 2))
            sql = f"SELECT * FROM ({base_subquery}) t USING SAMPLE {pct}% (bernoulli, {use_seed}) LIMIT {int(pull_target)}"

        with self._cursor_lock:
            cur = self.con.cursor()
            cur.execute(sql, params)

        if use_weighted_context:
            frames: List[pd.DataFrame] = []
            collected = 0
            try:
                while collected < pull_target:
                    with self._cursor_lock:
                        chunk_df = cur.fetch_df_chunk(vectors_per_chunk)
                    if chunk_df is None or len(chunk_df) == 0:
                        break
                    frames.append(chunk_df)
                    collected += len(chunk_df)
            finally:
                with self._cursor_lock:
                    try:
                        cur.close()
                    except Exception:
                        pass

            if not frames:
                return
            pool_df = pd.concat(frames, ignore_index=True)
            if len(pool_df) > target:
                rng = np.random.default_rng(use_seed)
                w = _compute_context_match_weights(pool_df, product_context)
                u = np.clip(rng.random(len(pool_df)), 1e-12, 1.0)
                keys = np.log(u) / w
                top_idx = np.argpartition(keys, -target)[-target:]
                rng.shuffle(top_idx)
                pool_df = pool_df.iloc[top_idx].reset_index(drop=True)

            chunk_rows = max(25000, vectors_per_chunk * 2048)
            for start in range(0, len(pool_df), chunk_rows):
                yield pool_df.iloc[start : start + chunk_rows]
            return

        remaining = target
        try:
            while remaining > 0:
                with self._cursor_lock:
                    chunk_df = cur.fetch_df_chunk(vectors_per_chunk)
                if chunk_df is None or len(chunk_df) == 0:
                    break
                if len(chunk_df) > remaining:
                    chunk_df = chunk_df.iloc[:remaining]
                remaining -= len(chunk_df)
                yield chunk_df
        finally:
            with self._cursor_lock:
                try:
                    cur.close()
                except Exception:
                    pass

    def get_by_id(self, persona_id: str) -> Optional[Dict[str, Any]]:
        """Retrieves a single persona record safely using parameterized query."""
        sql = f"SELECT {PERSONA_SELECT_COLS} FROM read_parquet(?) WHERE persona_id = ? LIMIT 1"
        with self._cursor_lock:
            cur = self.con.cursor()
            df = cur.execute(sql, [self.parquet_path, persona_id]).df()
        if len(df) == 0:
            return None
        return df.iloc[0].to_dict()

    def search(
        self,
        city: Optional[str] = None,
        state: Optional[str] = None,
        occupation: Optional[str] = None,
        min_age: Optional[int] = None,
        max_age: Optional[int] = None,
        min_income: Optional[int] = None,
        max_income: Optional[int] = None,
        gender: Optional[str] = None,
        lifestyle: Optional[str] = None,
        limit: int = 10,
        randomize: bool = False,
        seed: Optional[int] = None,
    ) -> List[Dict[str, Any]]:
        """Filters personas safely by demographic and socioeconomic criteria."""
        conditions: List[str] = []
        params: List[Any] = [self.parquet_path]

        for col, val in (
            ("city", city),
            ("state", state),
            ("occupation", occupation),
            ("gender", gender),
            ("lifestyle", lifestyle),
        ):
            if val is not None and str(val).strip():
                conditions.append(f"{col} = ?")
                params.append(str(val).strip())

        for clause, val in (
            ("age >= ?", min_age),
            ("age <= ?", max_age),
            ("income_inr >= ?", min_income),
            ("income_inr <= ?", max_income),
        ):
            if val is not None:
                conditions.append(clause)
                params.append(int(val))

        where_clause = f"WHERE {' AND '.join(conditions)}" if conditions else ""
        lim = max(int(limit), 1)
        if randomize:
            use_seed = str(seed if seed is not None else self._rng.randint(1, 2_000_000_000))
            params.append(use_seed)
            params.append(lim)
            sql = (
                f"SELECT {PERSONA_SELECT_COLS} FROM read_parquet(?) {where_clause} "
                f"ORDER BY hash(persona_id || ?) LIMIT ?"
            )
        else:
            params.append(lim)
            sql = f"SELECT {PERSONA_SELECT_COLS} FROM read_parquet(?) {where_clause} LIMIT ?"

        with self._cursor_lock:
            cur = self.con.cursor()
            df = cur.execute(sql, params).df()
        return df.to_dict("records")

    def get_exemplars(
        self,
        min_age: Optional[int] = None,
        max_age: Optional[int] = None,
        randomize: bool = True,
        seed: Optional[int] = None,
    ) -> Dict[str, Dict[str, Any]]:
        """Fetches 4 fresh diverse exemplar personas constrained by Target Age Group."""
        use_seed = int(seed) if seed is not None else (self._rng.randint(1, 2_000_000_000) if randomize else 42)
        age_suffix = f" ({min_age or 18}–{max_age or '65+'})" if (min_age is not None or max_age is not None) else ""

        exemplar_a = self.search(
            min_age=min_age, max_age=max_age, max_income=380000,
            limit=1, randomize=randomize, seed=use_seed + 1,
        )
        exemplar_b = self.search(
            min_age=min_age, max_age=max_age, min_income=1100000,
            limit=1, randomize=randomize, seed=use_seed + 2,
        )
        exemplar_c = self.search(
            min_age=min_age, max_age=max_age, lifestyle="Health-Conscious",
            limit=1, randomize=randomize, seed=use_seed + 3,
        ) or self.search(
            min_age=min_age, max_age=max_age, lifestyle="Balanced",
            limit=1, randomize=randomize, seed=use_seed + 4,
        )
        exemplar_d = self.search(
            min_age=min_age, max_age=max_age, min_income=400000, max_income=1000000,
            limit=1, randomize=randomize, seed=use_seed + 5,
        )

        fallback_pool = self.search(
            min_age=min_age, max_age=max_age, limit=8, randomize=randomize, seed=use_seed + 6,
        ) or self.search(limit=8, randomize=randomize, seed=use_seed + 7)

        seen_ids = set()

        def _pick(primary: List[Dict[str, Any]], idx: int) -> Dict[str, Any]:
            for cand in primary:
                pid = cand.get("persona_id")
                if pid not in seen_ids:
                    seen_ids.add(pid)
                    return cand
            for cand in fallback_pool:
                pid = cand.get("persona_id")
                if pid not in seen_ids:
                    seen_ids.add(pid)
                    return cand
            return {
                "persona_id": f"FALLBACK-{idx + 1}",
                "age": min_age or (24 + idx * 7),
                "gender": "Female" if idx % 2 == 0 else "Male",
                "city": ["Mumbai", "Bengaluru", "Jaipur", "Pune"][idx % 4],
                "state": ["Maharashtra", "Karnataka", "Rajasthan", "Maharashtra"][idx % 4],
                "occupation": "Professional",
                "income_inr": 600000,
            }

        return {
            f"Persona A — Value-Conscious Buyer{age_suffix}": _pick(exemplar_a, 0),
            f"Persona B — Affluent Early Adopter{age_suffix}": _pick(exemplar_b, 1),
            f"Persona C — Quality & Wellness Seeker{age_suffix}": _pick(exemplar_c, 2),
            f"Persona D — Pragmatic Middle-Class Evaluator{age_suffix}": _pick(exemplar_d, 3),
        }
