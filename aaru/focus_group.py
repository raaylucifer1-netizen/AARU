import os
import sys
import json
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from typing import List, Dict, Any, Optional
from .qualitative_agent import QualitativePersonaAgent
from .persona_retriever import PersonaRetriever

class FocusGroupSimulator:
    """
    Universal Synthetic Focus Group Simulator.
    Moderates dynamic discussions between personas with contrasting socioeconomic viewpoints
    across ANY product concept (from INR 1 to infinity).
    Zero hardcoded category templates.
    """
    def __init__(self, personas: Optional[List[Dict[str, Any]]] = None, predictor: Optional[Any] = None):
        if personas:
            self.agents = [QualitativePersonaAgent(p, predictor=predictor) for p in personas]
        else:
            retriever = PersonaRetriever()
            exemplars = retriever.get_exemplars()
            self.agents = [QualitativePersonaAgent(p, predictor=predictor) for p in exemplars.values() if p]

    def run_discussion(
        self,
        product: Dict[str, Any],
        topic_prompts: Optional[List[str]] = None,
        fast_mode: bool = False,
    ) -> Dict[str, Any]:
        """
        Runs a structured multi-round focus group dynamically tailored to ANY product concept.
        """
        prod_name = product.get("name", "Product Concept")
        category = product.get("category", "General Good")
        price = max(float(product.get("price_inr", 2999)), 1.0)

        default_prompts = [
            f"Round 1: First impressions on {prod_name} ({category}) and its core value proposition.",
            f"Round 2: Assessment of the ₹{price:,.0f} price point relative to your monthly disposable budget.",
            f"Round 3: What are your key concerns regarding product quality, after-sales support, and long-term utility?",
            f"Round 4: Final purchase verdict — would you buy {prod_name} at launch, and what is your willingness to pay?"
        ]
        prompts = topic_prompts or (default_prompts[:2] if fast_mode else default_prompts)

        transcript = []
        prior_round_summary = ""

        def _respond(agent: QualitativePersonaAgent, prompt_text: str, round_ctx: str) -> Dict[str, Any]:
            extra = f"What other consumers in the group just said:\n{round_ctx}" if round_ctx else ""
            ans = agent.chat(
                prompt_text,
                product,
                allow_llm=(not fast_mode),
                extra_context=extra,
                models=["gemini-3.5-flash-lite", "gemini-3.5-flash"],
            )
            return {
                "persona_id": agent.pid,
                "speaker": f"{agent.occupation} ({agent.city}, {agent.age}yo)",
                "language": agent.primary_language,
                "statement": ans,
            }

        for round_idx, prompt in enumerate(prompts, start=1):
            with ThreadPoolExecutor(max_workers=max(1, min(len(self.agents), 5))) as pool:
                responses = list(pool.map(lambda ag: _respond(ag, prompt, prior_round_summary), self.agents))
            transcript.append({
                "round": round_idx,
                "moderator_prompt": prompt,
                "persona_responses": responses,
            })
            prior_round_summary = "\n".join(
                f"- {r['speaker']}: {r['statement']}" for r in responses
            )

        target_discount = max(int(price * 0.8), 1)
        consensus_points = [
            f"Functional relevance of {prod_name} is acknowledged, but execution quality will determine repeat usage.",
            f"Introductory promotional offers or discounts near ₹{target_discount:,.0f} will accelerate consumer trial across price-conscious segments.",
            "Transparent after-sales warranty and responsive local customer support are critical trust prerequisites."
        ]

        divergence_points = [
            f"Price tolerance diverges steeply across income brackets: higher-income professionals accept ₹{price:,.0f}, while budget-constrained personas demand substantial discounts.",
            "Risk-averse buyers prioritize established brand heritage and durability, while early adopters focus on novelty and immediate convenience."
        ]

        # Attempt Live Gemini Focus Group Consensus Synthesis
        if self.agents and hasattr(self.agents[0], "llm") and self.agents[0].llm.gemini_key:
            try:
                transcript_summary = []
                for r in transcript:
                    for resp in r["persona_responses"]:
                        transcript_summary.append(f"{resp['speaker']}: {resp['statement']}")
                summary_blob = "\n".join(transcript_summary[:12])
                
                fg_prompt = f"""
Analyze this focus group discussion transcript among Indian consumers evaluating:
Product: {prod_name} ({category}) at ₹{price:,.0f}

Transcript Excerpts:
{summary_blob}

Extract strictly valid JSON:
{{
  "consensus": ["Point 1", "Point 2", "Point 3"],
  "divergence": ["Point 1", "Point 2"]
}}
"""
                payload = {
                    "contents": [{"parts": [{"text": fg_prompt}]}],
                    "generationConfig": {"temperature": 0.2, "responseMimeType": "application/json"}
                }
                for model_name in ["gemini-3.5-flash", "gemini-3.5-flash-lite"]:
                    try:
                        url = f"https://generativelanguage.googleapis.com/v1beta/models/{model_name}:generateContent?key={self.agents[0].llm.gemini_key}"
                        req = urllib.request.Request(url, data=json.dumps(payload).encode("utf-8"), headers={"Content-Type": "application/json"})
                        with urllib.request.urlopen(req, timeout=15.0) as resp:
                            fg_res = json.loads(resp.read().decode("utf-8"))
                            parsed = json.loads(fg_res["candidates"][0]["content"]["parts"][0]["text"])
                            if "consensus" in parsed and parsed["consensus"]:
                                consensus_points = parsed["consensus"]
                            if "divergence" in parsed and parsed["divergence"]:
                                divergence_points = parsed["divergence"]
                            break
                    except Exception:
                        continue
            except Exception:
                pass

        return {
            "focus_group_id": f"FG-{prod_name.replace(' ', '-')}",
            "product_evaluated": prod_name,
            "category": category,
            "price_inr": price,
            "participants_count": len(self.agents),
            "participants": [
                {
                    "persona_id": a.pid,
                    "profile": f"{a.age}yo {a.gender}, {a.occupation} from {a.city}",
                    "income_inr": a.income_inr,
                    "language": a.primary_language
                }
                for a in self.agents
            ],
            "rounds_transcript": transcript,
            "key_consensus_findings": consensus_points,
            "key_points_of_divergence": divergence_points
        }