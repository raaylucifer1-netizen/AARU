import glob
import os
import threading
import duckdb
from typing import Optional, Dict, Any, List, Iterator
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


class PersonaRetriever:
    """
    Thread-safe DuckDB persona retrieval engine over 98 Parquet shards (1.47Cr personas).
    Uses parameterized SQL and cursor isolation.
    """

    def __init__(self, parquet_path: str = PARQUET_GLOB):
        self.parquet_path = parquet_path
        self.con = duckdb.connect()
        self._cursor_lock = threading.Lock()
        self._total_rows_cache: Optional[int] = None

    def shard_count(self) -> int:
        return len(glob.glob(self.parquet_path))

    def total_profiles_count(self) -> int:
        """Return total persona row count across all Parquet shards (cached)."""
        if self._total_rows_cache is not None:
            return self._total_rows_cache
        with self._cursor_lock:
            cur = self.con.cursor()
            try:
                row = cur.execute("SELECT COUNT(*) FROM read_parquet(?)", [self.parquet_path]).fetchone()
                self._total_rows_cache = int(row[0]) if row else 14700000
            finally:
                cur.close()
        return self._total_rows_cache

    def iter_simulation_batches(
        self,
        cohort_size: int = 10000,
        vectors_per_chunk: int = 25,
    ) -> Iterator[pd.DataFrame]:
        """
        Stream stratified or full-population persona DataFrames (~51,200 rows/chunk)
        from DuckDB in bounded memory, supporting 1,000 up to all 14,700,000 profiles.
        """
        total_available = self.total_profiles_count()
        target = min(max(int(cohort_size), 1), total_available)

        if target >= total_available:
            sql = f"SELECT {SIMULATION_SELECT_COLS} FROM read_parquet(?)"
            params: List[Any] = [self.parquet_path]
        elif target <= 1000000:
            # Exact uniform reservoir sample across all 98 Parquet shards with deterministic seed 42
            sql = (
                f"SELECT {SIMULATION_SELECT_COLS} FROM read_parquet(?) "
                f"USING SAMPLE reservoir({int(target)} ROWS) REPEATABLE (42)"
            )
            params = [self.parquet_path]
        else:
            # High-volume streaming Bernoulli sample capped at exact requested target rows
            pct = min(99.9, round((target / max(total_available, 1)) * 108.0, 2))
            sql = (
                f"SELECT {SIMULATION_SELECT_COLS} FROM read_parquet(?) "
                f"USING SAMPLE {pct}% (bernoulli, 42) LIMIT {int(target)}"
            )
            params = [self.parquet_path]

        with self._cursor_lock:
            cur = self.con.cursor()
            cur.execute(sql, params)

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
        params.append(max(int(limit), 1))
        sql = f"SELECT {PERSONA_SELECT_COLS} FROM read_parquet(?) {where_clause} LIMIT ?"

        with self._cursor_lock:
            cur = self.con.cursor()
            df = cur.execute(sql, params).df()
        return df.to_dict("records")

    def get_exemplars(self) -> Dict[str, Dict[str, Any]]:
        """Fetches the 4 reference exemplar personas cleanly with fallback if sparse."""
        exemplar_a = self.search(city="Indore", occupation="Student", max_income=250000, limit=1)
        exemplar_b = self.search(city="Bengaluru", occupation="Software Engineer", min_income=1200000, limit=1)
        exemplar_c = self.search(city="Pune", min_age=28, max_age=36, lifestyle="Balanced", limit=1)
        exemplar_d = self.search(city="Jaipur", occupation="Business Owner", min_age=38, max_age=52, limit=1)

        fallback_pool = self.search(limit=4)
        def _pick(primary: List[Dict[str, Any]], idx: int) -> Dict[str, Any]:
            if primary:
                return primary[0]
            return fallback_pool[idx] if idx < len(fallback_pool) else {
                "persona_id": f"FALLBACK-{idx + 1}",
                "age": 28 + idx * 5,
                "gender": "Female" if idx % 2 == 0 else "Male",
                "city": "Delhi",
                "state": "Delhi",
                "occupation": "Professional",
                "income_inr": 600000,
            }

        return {
            "Persona A — Budget-Conscious Student": _pick(exemplar_a, 0),
            "Persona B — Technology-Oriented Professional": _pick(exemplar_b, 1),
            "Persona C — Fitness-Focused Consumer": _pick(exemplar_c, 2),
            "Persona D — Reliability-Conscious Professional": _pick(exemplar_d, 3),
        }
