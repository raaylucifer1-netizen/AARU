"""AI Engine routes wrapping aaru/*.py models, DuckDB shards, and streaming persona chat."""

import glob
import json
import threading
import time
from typing import Any, AsyncGenerator, Dict, List, Optional

from fastapi import APIRouter, Depends, HTTPException, Request, status
from fastapi.responses import StreamingResponse
import httpx
from starlette.concurrency import run_in_threadpool

from aaru import (
    FocusGroupSimulator,
    ModelFeatureMappingEngine,
    QualitativePersonaAgent,
    UniversalMarketSimulator,
)
from aaru.continuous_learner import OnlineContinuousLearner

from ..schemas import (
    DatabaseQueryRequest,
    DatabaseQueryResponse,
    FocusGroupRequest,
    FocusGroupResponse,
    HealthResponse,
    InterviewStreamRequest,
    RetrainRequest,
    RetrainResponse,
    SimulateRequest,
    SimulateResponse,
)
from ..security import (
    AuthenticatedUser,
    consume_user_credit,
    persist_private_record,
    require_authenticated_user,
    verify_internal_secret,
)

router = APIRouter()

PERSONA_COLUMNS = (
    "persona_id, age, gender, city, state, occupation, education, income_inr, language, "
    "marital_status, children, lifestyle, shopping_frequency, technology_adoption, "
    "online_shopping_pct, offline_shopping_pct, payment_method, vehicle, health_consciousness, "
    "food_preference, political_interest, social_media_usage, brand_loyalty, price_sensitivity, "
    "risk_taking, impulse_buying, discount_preference, premium_preference, preferred_brand, "
    "communication_style, response_length, openness, conscientiousness, extraversion, "
    "agreeableness, neuroticism, confidence, optimism, patience, curiosity, practicality, "
    "emotional_score, trust_in_online_reviews, influencer_susceptibility"
)


def _sse_event(payload: Dict[str, Any]) -> str:
    return f"data: {json.dumps(payload, ensure_ascii=False)}\n\n"


def _fetch_persona_by_id_safe(retriever: Any, persona_id: str) -> Optional[Dict[str, Any]]:
    """Parameterized DuckDB lookup by persona_id using a thread-local cursor."""
    cursor = retriever.con.cursor()
    sql = f"SELECT {PERSONA_COLUMNS} FROM read_parquet(?) WHERE persona_id = ? LIMIT 1"
    df = cursor.execute(sql, [retriever.parquet_path, persona_id]).df()
    if len(df) == 0:
        return None
    return df.iloc[0].to_dict()


def _query_personas_safe(retriever: Any, filters: DatabaseQueryRequest) -> List[Dict[str, Any]]:
    """Parameterized DuckDB search preventing SQL injection."""
    conditions: List[str] = []
    params: List[Any] = [retriever.parquet_path]

    equality_filters = [
        ("city", filters.city),
        ("state", filters.state),
        ("occupation", filters.occupation),
        ("gender", filters.gender),
        ("lifestyle", filters.lifestyle),
    ]
    for col, val in equality_filters:
        if val is not None and val.strip():
            conditions.append(f"{col} = ?")
            params.append(val.strip())

    range_filters = [
        ("age >= ?", filters.min_age),
        ("age <= ?", filters.max_age),
        ("income_inr >= ?", filters.min_income),
        ("income_inr <= ?", filters.max_income),
    ]
    for clause, val in range_filters:
        if val is not None:
            conditions.append(clause)
            params.append(val)

    where_sql = f"WHERE {' AND '.join(conditions)}" if conditions else ""
    params.append(filters.limit)
    sql = f"SELECT {PERSONA_COLUMNS} FROM read_parquet(?) {where_sql} LIMIT ?"

    cursor = retriever.con.cursor()
    df = cursor.execute(sql, params).df()
    return df.to_dict("records")


def _run_simulation_sync(engine_state: Any, req: SimulateRequest) -> Dict[str, Any]:
    """Execute Stage 1 + 5-Pillar simulation without mutating shared simulator sample_size."""
    ctx = req.business_context.model_dump() if req.business_context else {}
    p_min = req.price_min if req.price_min is not None else round(req.price_inr * 0.75, 2)
    p_max = req.price_max if req.price_max is not None else round(req.price_inr * 1.35, 2)

    mapped_product = ModelFeatureMappingEngine.map_to_simulation_product(
        name=req.product_name,
        brand=req.brand,
        industry=req.industry,
        category=req.category,
        subcategory=req.subcategory or req.category,
        selling_price=req.price_inr,
        price_range_min=p_min,
        price_range_max=p_max,
        description=req.description,
        target_audience={"price_min": p_min, "price_max": p_max, "category": req.category, "industry": req.industry},
        technical_specs=req.technical_specs,
        business_context=ctx,
    )
    custom_curve = ModelFeatureMappingEngine.extract_custom_price_curve_points(p_min, req.price_inr, p_max)

    effective_cohort = req.cohort_size if req.cohort_size is not None else req.sample_size
    scoped_sim = UniversalMarketSimulator.__new__(UniversalMarketSimulator)
    scoped_sim.sample_size = int(effective_cohort)
    scoped_sim.retriever = engine_state.retriever
    scoped_sim.predictor = engine_state.predictor
    scoped_sim.web_intelligence = engine_state.simulator.web_intelligence

    return scoped_sim.run_simulation(
        product_name=mapped_product["name"],
        category=req.category,
        price_inr=req.price_inr,
        novelty=req.novelty,
        description=mapped_product["description"],
        key_specs=req.technical_specs,
        custom_price_points=custom_curve,
        target_age_group=req.target_age_group,
        target_age_min=req.target_age_min,
        target_age_max=req.target_age_max,
        randomize_cohort=req.randomize_cohort,
        industry=req.industry,
        sales_channels=mapped_product.get("sales_channels"),
    )


@router.get("/health", response_model=HealthResponse, tags=["System"])
async def health_check(request: Request) -> HealthResponse:
    """Return readiness telemetry for the preloaded PyTorch Two-Tower model and DuckDB shards."""
    retriever = getattr(request.app.state, "retriever", None)
    predictor = getattr(request.app.state, "predictor", None)
    shards = glob.glob(retriever.parquet_path) if retriever else []

    param_count = None
    if predictor and getattr(predictor, "model", None) is not None:
        param_count = sum(p.numel() for p in predictor.model.parameters())

    two_tower_ok = bool(predictor and getattr(predictor, "is_two_tower", False))
    return HealthResponse(
        status="ok" if (two_tower_ok and len(shards) > 0) else "degraded",
        two_tower_loaded=two_tower_ok,
        device=str(predictor.device) if predictor else "uninitialized",
        parquet_shards_available=len(shards),
        total_model_parameters=param_count,
        continuous_learning=OnlineContinuousLearner().get_learning_status(),
    )


@router.post("/api/simulate", response_model=SimulateResponse, tags=["Simulation Engine"])
async def run_market_simulation(
    payload: SimulateRequest,
    request: Request,
    user: AuthenticatedUser = Depends(require_authenticated_user),
) -> SimulateResponse:
    """Run the 5-Pillar In-Silicon Market Simulation for an authenticated user."""
    credits_left = await consume_user_credit(user.user_id, "simulation")

    sim_result = await run_in_threadpool(_run_simulation_sync, request.app.state, payload)

    persisted_id = None
    if payload.persist_to_db:
        persisted_id = await persist_private_record(
            "simulations",
            {
                "user_id": user.user_id,
                "title": payload.product_name,
                "product_specs": payload.model_dump(exclude={"persist_to_db"}),
                "pillar_outputs": sim_result,
                "status": "completed",
            },
        )

    return SimulateResponse(
        simulation_id=str(sim_result.get("simulation_id", f"SIM-{int(time.time())}")),
        persisted_record_id=persisted_id,
        credits_remaining=credits_left,
        result=sim_result,
    )


@router.post("/api/interview/stream", tags=["Qualitative Agents"])
async def stream_persona_interview(
    payload: InterviewStreamRequest,
    request: Request,
    user: AuthenticatedUser = Depends(require_authenticated_user),
) -> StreamingResponse:
    """Stream real-time persona interview responses via Server-Sent Events (SSE)."""
    credits_left = await consume_user_credit(user.user_id, "interview")

    persona = payload.persona_profile
    if not persona and payload.persona_id:
        persona = await run_in_threadpool(_fetch_persona_by_id_safe, request.app.state.retriever, payload.persona_id)
    if not persona:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Requested persona was not found.")

    agent = QualitativePersonaAgent(persona, request.app.state.predictor)
    st1 = await run_in_threadpool(agent.predictor.predict_persona, agent.profile, payload.product)

    async def event_stream() -> AsyncGenerator[str, None]:
        yield _sse_event(
            {
                "type": "anchor",
                "persona_id": agent.pid,
                "language": agent.primary_language,
                "stage_1": st1,
                "credits_remaining": credits_left,
            }
        )

        prod_name = payload.product.get("name", "Product Concept")
        category = payload.product.get("category", "General Good")
        price = max(float(payload.product.get("price_inr", 2999)), 1.0)
        monthly_income = max(agent.income_inr / 12.0, 1000.0)

        history_lines = "\n".join(f"{m.role.upper()}: {m.content}" for m in payload.history[-6:])
        sys_prompt = (
            "You are a synthetic Indian consumer persona in a market research interview.\n"
            f"Profile: {agent.occupation} from {agent.city}, {agent.state} ({agent.age}yo {agent.gender}), "
            f"Annual Income INR {agent.income_inr:,.0f} (Monthly INR {monthly_income:,.0f}), "
            f"Style: {agent.comm_style}, Tongue: {agent.primary_language}.\n"
            f"Product Tested: {prod_name} ({category}) at INR {price:,.0f}.\n"
            f"Stage 1 Quantitative Anchors (DO NOT CONTRADICT): Rating {st1['predicted_rating']}/5, "
            f"Intent {st1['purchase_intent']}%, Perception: {st1['price_perception']}.\n"
            f"Respond naturally in first-person {agent.primary_language} (2-4 concise sentences)."
        )
        user_prompt = f"{history_lines}\nUSER: {payload.question}".strip() if history_lines else payload.question

        streamed_chunks: List[str] = []
        if agent.llm.gemini_key:
            url = (
                "https://generativelanguage.googleapis.com/v1beta/models/"
                f"gemini-2.5-flash:streamGenerateContent?alt=sse&key={agent.llm.gemini_key}"
            )
            body = {
                "systemInstruction": {"parts": [{"text": sys_prompt}]},
                "contents": [{"parts": [{"text": user_prompt}]}],
                "generationConfig": {"temperature": 0.4},
            }
            try:
                async with httpx.AsyncClient(timeout=20.0) as client:
                    async with client.stream("POST", url, json=body) as resp:
                        if resp.status_code == 200:
                            async for line in resp.aiter_lines():
                                if not line.startswith("data: "):
                                    continue
                                raw_json = line[6:].strip()
                                if not raw_json or raw_json == "[DONE]":
                                    continue
                                parsed = json.loads(raw_json)
                                parts = (
                                    parsed.get("candidates", [{}])[0]
                                    .get("content", {})
                                    .get("parts", [])
                                )
                                for part in parts:
                                    text_chunk = part.get("text", "")
                                    if text_chunk:
                                        streamed_chunks.append(text_chunk)
                                        yield _sse_event({"type": "token", "text": text_chunk})
            except Exception:
                pass

        if not streamed_chunks:
            fallback_reply = await run_in_threadpool(agent.chat, payload.question, payload.product)
            words = fallback_reply.split(" ")
            for i in range(0, len(words), 4):
                chunk = " ".join(words[i : i + 4]) + (" " if i + 4 < len(words) else "")
                streamed_chunks.append(chunk)
                yield _sse_event({"type": "token", "text": chunk})

        yield _sse_event({"type": "done", "full_text": "".join(streamed_chunks).strip()})

    return StreamingResponse(
        event_stream(),
        media_type="text/event-stream",
        headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"},
    )


def _run_focus_group_sync(engine_state: Any, req: FocusGroupRequest) -> Dict[str, Any]:
    personas: List[Dict[str, Any]] = []
    if req.persona_ids:
        for pid in req.persona_ids:
            found = _fetch_persona_by_id_safe(engine_state.retriever, pid)
            if found:
                personas.append(found)
    if not personas:
        exemplars = engine_state.retriever.get_exemplars()
        personas = [p for p in exemplars.values() if p]

    fg = FocusGroupSimulator(personas=personas)
    return fg.run_discussion(req.product, topic_prompts=req.topic_prompts)


@router.post("/api/focus-group", response_model=FocusGroupResponse, tags=["Qualitative Agents"])
async def run_focus_group(
    payload: FocusGroupRequest,
    request: Request,
    user: AuthenticatedUser = Depends(require_authenticated_user),
) -> FocusGroupResponse:
    """Run a 4-round Synthetic Focus Group debate for an authenticated user."""
    credits_left = await consume_user_credit(user.user_id, "focus_group")
    fg_result = await run_in_threadpool(_run_focus_group_sync, request.app.state, payload)

    persisted_id = None
    if payload.persist_to_db:
        persisted_id = await persist_private_record(
            "focus_groups",
            {
                "user_id": user.user_id,
                "simulation_id": payload.simulation_id,
                "config": {"product": payload.product, "persona_ids": payload.persona_ids},
                "transcript": fg_result.get("rounds_transcript", []),
                "summary": {
                    "consensus": fg_result.get("key_consensus_findings", []),
                    "divergence": fg_result.get("key_points_of_divergence", []),
                },
            },
        )

    return FocusGroupResponse(
        focus_group_id=str(fg_result.get("focus_group_id", f"FG-{int(time.time())}")),
        persisted_record_id=persisted_id,
        credits_remaining=credits_left,
        result=fg_result,
    )


@router.post("/api/database/query", response_model=DatabaseQueryResponse, tags=["Persona Database"])
async def query_persona_database(
    payload: DatabaseQueryRequest,
    request: Request,
    _: AuthenticatedUser = Depends(require_authenticated_user),
) -> DatabaseQueryResponse:
    """Execute a safe parameterized query over the 1.47Cr DuckDB Parquet persona shards."""
    rows = await run_in_threadpool(_query_personas_safe, request.app.state.retriever, payload)
    return DatabaseQueryResponse(count=len(rows), personas=rows)


_RETRAIN_LOCK = threading.Lock()
_RETRAIN_ACTIVE = False


@router.post("/api/admin/retrain", response_model=RetrainResponse, tags=["Admin Maintenance"])
async def admin_retrain_two_tower(
    payload: RetrainRequest,
    request: Request,
    _: None = Depends(verify_internal_secret),
) -> RetrainResponse:
    """
    Internal founder-only maintenance endpoint (protected by X-Internal-Secret)
    to reset corrupted online weights to base or trigger background Two-Tower retraining.
    """
    global _RETRAIN_ACTIVE
    predictor = getattr(request.app.state, "predictor", None)
    if predictor is None:
        raise HTTPException(status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail="Predictor not initialized.")

    if payload.mode == "reset_base":
        restored = OnlineContinuousLearner().reset_to_base_weights(predictor)
        if not restored:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Base checkpoint two_tower_base_net.pt not found. Run retrain first.",
            )
        return RetrainResponse(
            ok=True,
            mode="reset_base",
            message="Restored verified base Two-Tower weights cleanly.",
            details=OnlineContinuousLearner().get_learning_status(),
        )

    with _RETRAIN_LOCK:
        if _RETRAIN_ACTIVE:
            return RetrainResponse(
                ok=True,
                mode="retrain",
                message="A Two-Tower retraining job is already running in the background.",
            )
        _RETRAIN_ACTIVE = True

    def _bg_retrain() -> None:
        global _RETRAIN_ACTIVE
        try:
            from ..retrain_two_tower import retrain_model

            retrain_model(
                persona_sample=payload.personas,
                num_pairs=payload.pairs,
                epochs=payload.epochs,
            )
            predictor.reload_weights()
        except Exception as exc:
            print(f"[AdminRetrain] Background retraining failed: {exc}")
        finally:
            with _RETRAIN_LOCK:
                _RETRAIN_ACTIVE = False

    threading.Thread(target=_bg_retrain, daemon=True).start()
    return RetrainResponse(
        ok=True,
        mode="retrain",
        message="Two-Tower background retraining job started cleanly.",
        details={"personas": payload.personas, "pairs": payload.pairs, "epochs": payload.epochs},
    )
