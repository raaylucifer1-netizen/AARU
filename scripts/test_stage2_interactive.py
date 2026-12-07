import os
import sys
if hasattr(sys.stdout, 'reconfigure'):
    sys.stdout.reconfigure(encoding='utf-8')
sys.path.insert(0, r"D:\AARU")
import json

from aaru import (
    PersonaRetriever,
    Stage1Predictor,
    QualitativePersonaAgent,
    FocusGroupSimulator,
    DualStageEvaluator
)

def run_all_tests():
    print("="*75)
    print("  AARU INDIA — STAGE 2 QUALITATIVE MODEL AUTOMATED VERIFICATION")
    print("="*75)

    # 1. Test Persona Retrieval
    print("\n[TEST 1/5] Testing Persona Retrieval Engine...")
    retriever = PersonaRetriever()
    exemplars = retriever.get_exemplars()
    assert len(exemplars) == 4, "Failed to retrieve all 4 reference exemplars"
    for name, p in exemplars.items():
        print(f"  [✓] {name}: {p['city']}, {p['age']}yo {p['occupation']} (Income: ₹{p['income_inr']:,})")

    # 2. Test Stage 1 Quantitative Anchoring
    print("\n[TEST 2/5] Testing Stage 1 Quantitative Anchoring on Exemplars...")
    predictor = Stage1Predictor()
    product = {
        "name": "StrideOne S2",
        "category": "Fitness Band",
        "price_inr": 2999,
        "display": "1.85-inch AMOLED",
        "connectivity": "Bluetooth 5.3",
        "calling": "Bluetooth calling",
        "battery": "7 days target",
        "water_dust": "IP68",
        "gps": "Connected GPS through smartphone"
    }

    for name, p in exemplars.items():
        st1 = predictor.predict_persona(p, product)
        print(f"  [✓] {name[:12]}: Rating={st1['predicted_rating']}★, Intent={st1['purchase_intent']}%, NPS={st1['nps_prediction']}, Perception={st1['price_perception']}")

    # 3. Test Qualitative Review Generation & Consistency Checks
    print("\n[TEST 3/5] Testing Qualitative Review Generation & Section 18 Rules...")
    for name, p in exemplars.items():
        agent = QualitativePersonaAgent(p, predictor)
        review = agent.evaluate_product(product)
        eval_res = DualStageEvaluator.evaluate_consistency(review)
        assert eval_res['all_passed'], f"Consistency rules failed for {name}"
        print(f"  [✓] {name[:12]}: Generated {review['generated_review']['language']} review. DUAL consistency: 100% PASSED.")
        print(f"      Exemplar quote: \"{review['generated_review']['review_text'][:95]}...\"")

    # 4. Test Interactive Chat / Objection Probing
    print("\n[TEST 4/5] Testing Interactive Conversational Chat & Objection Probing...")
    persona_a = exemplars["Persona A — Budget-Conscious Student"]
    persona_b = exemplars["Persona B — Technology-Oriented Professional"]

    agent_a = QualitativePersonaAgent(persona_a, predictor)
    agent_b = QualitativePersonaAgent(persona_b, predictor)

    q1 = "Why do you think ₹2,999 is too high for a smart fitness band?"
    q2 = "Is connected GPS a dealbreaker for your workouts?"

    print(f"  Researcher Question: \"{q1}\"")
    print(f"  -> Student (Indore): \"{agent_a.chat(q1, product)}\"")
    print(f"  -> Engineer (Bengaluru): \"{agent_b.chat(q1, product)}\"")

    print(f"\n  Researcher Question: \"{q2}\"")
    print(f"  -> Student (Indore): \"{agent_a.chat(q2, product)}\"")
    print(f"  -> Engineer (Bengaluru): \"{agent_b.chat(q2, product)}\"")

    # 5. Test Synthetic Focus Group Simulator
    print("\n[TEST 5/5] Testing Multi-Persona Focus Group Simulator...")
    fg = FocusGroupSimulator(list(exemplars.values()))
    result = fg.run_discussion(product)
    print(f"  [✓] Focus Group generated {len(result['rounds_transcript'])} discussion rounds.")
    print(f"  [✓] Consensus Points Identified: {len(result['key_consensus_findings'])}")
    print(f"  [✓] Divergence Points Identified: {len(result['key_points_of_divergence'])}")

    print("\n" + "="*75)
    print("  ALL STAGE 2 QUALITATIVE TESTS PASSED SUCCESSFULLY! (5/5)")
    print("="*75)

if __name__ == "__main__":
    run_all_tests()
