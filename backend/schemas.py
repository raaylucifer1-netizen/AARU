"""Pydantic v2 request and response schemas for the AARU AI Engine API."""

from typing import Any, Dict, List, Literal, Optional
from pydantic import BaseModel, ConfigDict, Field, model_validator


class HealthResponse(BaseModel):
    status: Literal["ok", "degraded"]
    two_tower_loaded: bool
    device: str
    parquet_shards_available: int
    total_model_parameters: Optional[int] = None
    continuous_learning: Dict[str, Any] = Field(default_factory=dict)


class TargetAudienceInput(BaseModel):
    model_config = ConfigDict(extra="forbid")

    price_min: Optional[float] = Field(default=None, gt=0)
    price_max: Optional[float] = Field(default=None, gt=0)
    industry: Optional[str] = Field(default=None, max_length=120)
    category: Optional[str] = Field(default=None, max_length=120)


class BusinessContextInput(BaseModel):
    model_config = ConfigDict(extra="forbid")

    similar_product_in_market: str = Field(default="", max_length=200)
    rival_competitors: str = Field(default="", max_length=300)
    launch_context_or_festival: str = Field(default="", max_length=200)
    usp: str = Field(default="", max_length=400)
    primary_channels: List[str] = Field(default_factory=lambda: ["Online D2C", "Amazon/Flipkart"], max_length=10)
    novelty_level: str = Field(default="Incremental Upgrade", max_length=80)


class SimulateRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    product_name: str = Field(..., min_length=1, max_length=160)
    brand: str = Field(default="Brand", max_length=120)
    industry: str = Field(..., min_length=1, max_length=120)
    category: str = Field(..., min_length=1, max_length=120)
    subcategory: str = Field(default="", max_length=120)
    price_inr: float = Field(..., gt=0)
    price_min: Optional[float] = Field(default=None, gt=0)
    price_max: Optional[float] = Field(default=None, gt=0)
    novelty: Literal[
        "Incremental Upgrade",
        "Substantial Innovation",
        "Breakthrough / Radical New Category",
    ] = "Incremental Upgrade"
    description: str = Field(default="", max_length=2000)
    technical_specs: Dict[str, Any] = Field(default_factory=dict)
    business_context: Optional[BusinessContextInput] = None
    sample_size: int = Field(default=10000, ge=100, le=14700000)
    cohort_size: Optional[int] = Field(default=None, ge=1000, le=14700000)
    target_age_group: str = Field(default="all", max_length=32)
    target_age_min: Optional[int] = Field(default=None, ge=18, le=100)
    target_age_max: Optional[int] = Field(default=None, ge=18, le=100)
    randomize_cohort: bool = Field(default=True)
    persist_to_db: bool = Field(default=True)

    @model_validator(mode="after")
    def validate_price_bracket(self) -> "SimulateRequest":
        if self.price_min is not None and self.price_max is not None and self.price_min > self.price_max:
            raise ValueError("price_min cannot exceed price_max")
        if self.target_age_min is not None and self.target_age_max is not None and self.target_age_min > self.target_age_max:
            raise ValueError("target_age_min cannot exceed target_age_max")
        return self


class ExecutiveSummaryModel(BaseModel):
    model_config = ConfigDict(extra="allow")

    go_no_go_verdict: str
    adoption_score_pct: float = Field(..., ge=0.0, le=100.0)
    personas_evaluated: int = Field(default=0, ge=0)
    adopting_consumers_count: int = Field(default=0, ge=0)
    confidence_interval_pct: List[float] = Field(..., min_length=2, max_length=2)
    primary_market_verdict: str
    mean_predicted_rating: float = Field(..., ge=1.0, le=5.0)
    nps_score: float
    neural_affinity_score: float
    summary_narrative: str


class PriceElasticityCurveModel(BaseModel):
    model_config = ConfigDict(extra="allow")

    current_price_inr: float = Field(..., gt=0)
    optimal_price_inr: float = Field(..., gt=0)
    volume_penetration_price_inr: float = Field(..., gt=0)
    local_price_elasticity: float
    elasticity_verdict: str
    margin_vs_volume_tradeoff: str
    curve_points: List[Dict[str, Any]] = Field(default_factory=list)


class DemographicBreakdownModel(BaseModel):
    model_config = ConfigDict(extra="allow")

    city_tiers: List[Dict[str, Any]] = Field(default_factory=list)
    age_cohorts: List[Dict[str, Any]] = Field(default_factory=list)
    income_segments: List[Dict[str, Any]] = Field(default_factory=list)
    top_states: List[Dict[str, Any]] = Field(default_factory=list)


class FivePillarAnalysisModel(BaseModel):
    model_config = ConfigDict(extra="allow")

    pillar_1_market_adoption: str
    pillar_2_price_sensitivity: str
    pillar_3_competitive_positioning: str
    pillar_4_channel_launch_strategy: str
    pillar_5_risks_and_mitigation: str


class ConsumerFrictionActionsModel(BaseModel):
    model_config = ConfigDict(extra="allow")

    friction_points: List[Dict[str, Any]] = Field(default_factory=list)
    actionable_recommendations: List[str] = Field(default_factory=list)
    exemplar_reviews: List[Dict[str, Any]] = Field(default_factory=list)
    focus_group_synthesis: Dict[str, Any] = Field(default_factory=dict)


class StructuredSimulationReport(BaseModel):
    model_config = ConfigDict(extra="allow")

    simulation_id: str
    product: Dict[str, Any]
    simulation_runtime_sec: float
    execution_time_seconds: Optional[float] = None
    evaluated_sample_size: int
    personas_evaluated: Optional[int] = None
    adopting_consumers_count: Optional[int] = None
    model_checkpoint: Optional[str] = None
    data_source: Optional[str] = None
    executive_summary: ExecutiveSummaryModel
    price_elasticity_curve: PriceElasticityCurveModel
    demographic_breakdown: DemographicBreakdownModel
    five_pillar_analysis: FivePillarAnalysisModel
    consumer_friction_and_actions: ConsumerFrictionActionsModel
    macro_quantitative_predictions: Dict[str, Any]
    revenue_optimization_frontier: Dict[str, Any]
    temporal_bass_diffusion: Dict[str, Any]
    gtm_distribution_strategy: Dict[str, Any]
    geographic_interest_ranking: List[Dict[str, Any]] = Field(default_factory=list)
    qualitative_exemplar_reviews: List[Dict[str, Any]] = Field(default_factory=list)
    synthetic_focus_group: Dict[str, Any] = Field(default_factory=dict)
    live_competitor_intelligence: Dict[str, Any] = Field(default_factory=dict)
    brutal_reality_check: Dict[str, Any] = Field(default_factory=dict)
    continuous_learning_status: Dict[str, Any] = Field(default_factory=dict)


class SimulateResponse(BaseModel):
    simulation_id: str
    persisted_record_id: Optional[str] = None
    credits_remaining: Optional[int] = None
    result: StructuredSimulationReport


class RetrainRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    mode: Literal["retrain", "reset_base"] = "retrain"
    personas: int = Field(default=40000, ge=2000, le=150000)
    pairs: int = Field(default=50000, ge=2000, le=300000)
    epochs: int = Field(default=8, ge=1, le=20)


class RetrainResponse(BaseModel):
    ok: bool
    mode: str
    message: str
    details: Dict[str, Any] = Field(default_factory=dict)


class InterviewMessageItem(BaseModel):
    model_config = ConfigDict(extra="forbid")

    role: Literal["user", "assistant"]
    content: str = Field(..., min_length=1, max_length=2000)


class InterviewStreamRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    persona_id: Optional[str] = Field(default=None, max_length=64)
    persona_profile: Optional[Dict[str, Any]] = None
    product: Dict[str, Any] = Field(..., description="Product concept dictionary including name, category, price_inr")
    question: str = Field(..., min_length=1, max_length=2000)
    history: List[InterviewMessageItem] = Field(default_factory=list, max_length=30)

    @model_validator(mode="after")
    def validate_persona_source(self) -> "InterviewStreamRequest":
        if not self.persona_id and not self.persona_profile:
            raise ValueError("Either persona_id or persona_profile must be provided")
        return self


class FocusGroupRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    product: Dict[str, Any] = Field(..., description="Product concept dictionary including name, category, price_inr")
    persona_ids: Optional[List[str]] = Field(default=None, max_length=8)
    topic_prompts: Optional[List[str]] = Field(default=None, max_length=6)
    simulation_id: Optional[str] = None
    persist_to_db: bool = Field(default=True)


class FocusGroupResponse(BaseModel):
    focus_group_id: str
    persisted_record_id: Optional[str] = None
    credits_remaining: Optional[int] = None
    result: Dict[str, Any]


class DatabaseQueryRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    city: Optional[str] = Field(default=None, max_length=80)
    state: Optional[str] = Field(default=None, max_length=80)
    occupation: Optional[str] = Field(default=None, max_length=80)
    gender: Optional[Literal["Male", "Female", "Non-Binary", "Other"]] = None
    lifestyle: Optional[str] = Field(default=None, max_length=80)
    min_age: Optional[int] = Field(default=None, ge=18, le=100)
    max_age: Optional[int] = Field(default=None, ge=18, le=100)
    min_income: Optional[int] = Field(default=None, ge=0, le=500_000_000)
    max_income: Optional[int] = Field(default=None, ge=0, le=500_000_000)
    limit: int = Field(default=20, ge=1, le=100)

    @model_validator(mode="after")
    def validate_ranges(self) -> "DatabaseQueryRequest":
        if self.min_age is not None and self.max_age is not None and self.min_age > self.max_age:
            raise ValueError("min_age cannot exceed max_age")
        if self.min_income is not None and self.max_income is not None and self.min_income > self.max_income:
            raise ValueError("min_income cannot exceed max_income")
        return self


class DatabaseQueryResponse(BaseModel):
    count: int
    personas: List[Dict[str, Any]]


class SessionCookieRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    access_token: str = Field(..., min_length=20, max_length=4096)
    refresh_token: Optional[str] = Field(default=None, max_length=2048)
    expires_in: int = Field(default=3600, ge=60, le=604800)


class EmailAuthRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    email: str = Field(..., min_length=5, max_length=254)
    password: str = Field(..., min_length=6, max_length=128)
    full_name: Optional[str] = Field(default=None, max_length=120)


class MagicLinkRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    email: str = Field(..., min_length=5, max_length=254)
    next_path: Optional[str] = Field(default="/studio", max_length=200)


class ProfileUpdateRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    full_name: Optional[str] = Field(default=None, max_length=120)
    company_name: Optional[str] = Field(default=None, max_length=160)
    role_title: Optional[str] = Field(default=None, max_length=120)
    target_industry: Optional[str] = Field(default=None, max_length=120)


class AdminUserUpdateRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    is_suspended: Optional[bool] = None
    plan_tier: Optional[Literal["free", "founder_pro", "enterprise"]] = None
    simulations_remaining: Optional[int] = Field(default=None, ge=0, le=10000)
    interviews_remaining: Optional[int] = Field(default=None, ge=0, le=50000)
    focus_groups_remaining: Optional[int] = Field(default=None, ge=0, le=5000)
