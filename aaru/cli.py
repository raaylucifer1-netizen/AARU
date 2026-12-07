import os
import sys
if hasattr(sys.stdout, 'reconfigure'):
    sys.stdout.reconfigure(encoding='utf-8')
import json
from .persona_retriever import PersonaRetriever
from .stage1_predictor import Stage1Predictor
from .qualitative_agent import QualitativePersonaAgent
from .focus_group import FocusGroupSimulator
from .evaluator import DualStageEvaluator

PRODUCT_DEFAULT = {
    "name": "StrideOne S2",
    "category": "Fitness Band",
    "price_inr": 2999,
    "display": "1.85-inch AMOLED",
    "connectivity": "Bluetooth 5.3",
    "calling": "Bluetooth calling",
    "battery": "Up to 7 days typical-use target",
    "water_dust": "IP68",
    "gps": "Connected GPS through smartphone",
    "activity_modes": 120
}

def print_banner():
    print("\n" + "="*75)
    print("  AARU INDIA — STAGE 2: QUALITATIVE PERSONA REVIEW AGENT")
    print("  Synthetic Indian Consumer Interactive Testing Suite")
    print("="*75)

def interactive_interview():
    retriever = PersonaRetriever()
    predictor = Stage1Predictor()
    exemplars = retriever.get_exemplars()
    
    print("\nAvailable Reference Personas:")
    for idx, (label, p) in enumerate(exemplars.items(), start=1):
        print(f"  [{idx}] {label} — {p.get('city')}, {p.get('age')}yo {p.get('occupation')} (Income: ₹{p.get('income_inr', 0):,})")
    print("  [5] Custom Persona ID Lookup")
    print("  [6] Filter Search (City / Occupation)")

    choice = input("\nSelect persona to interview [1-6, default: 1]: ").strip() or "1"
    
    selected_persona = None
    exemplar_keys = list(exemplars.keys())
    if choice in ["1", "2", "3", "4"]:
        selected_persona = exemplars[exemplar_keys[int(choice) - 1]]
    elif choice == "5":
        pid = input("Enter Persona ID (e.g. P000128423): ").strip()
        selected_persona = retriever.get_by_id(pid)
        if not selected_persona:
            print(f"[!] Persona '{pid}' not found. Falling back to Persona A.")
            selected_persona = exemplars[exemplar_keys[0]]
    elif choice == "6":
        city = input("Filter by City (or press Enter): ").strip() or None
        occ = input("Filter by Occupation (or press Enter): ").strip() or None
        results = retriever.search(city=city, occupation=occ, limit=1)
        if results:
            selected_persona = results[0]
        else:
            print("[!] No matching persona found. Using Persona A.")
            selected_persona = exemplars[exemplar_keys[0]]
    else:
        selected_persona = exemplars[exemplar_keys[0]]

    agent = QualitativePersonaAgent(selected_persona, predictor)
    st1 = predictor.predict_persona(selected_persona, PRODUCT_DEFAULT)
    
    print("\n" + "-"*75)
    print(f"[*] PERSONA ACTIVE: {agent.occupation} from {agent.city} ({agent.age}yo, {agent.gender})")
    print(f"[*] Annual Income: ₹{agent.income_inr:,.0f} | Style: {agent.comm_style} | Tongue: {agent.primary_language}")
    print(f"[*] Stage 1 Anchors: Rating {st1['predicted_rating']}★ | Intent {st1['purchase_intent']}% | Perception: {st1['price_perception']}")
    print("-"*75)
    print("Type your question below (e.g., 'Do you like the AMOLED screen?', 'Why is ₹2,999 too much?', 'exit' to quit):")

    while True:
        try:
            user_msg = input("\nYou: ").strip()
            if not user_msg:
                continue
            if user_msg.lower() in ["exit", "quit", "q"]:
                break
            resp = agent.chat(user_msg, PRODUCT_DEFAULT)
            print(f"\n{agent.occupation} ({agent.city}): {resp}")
        except (KeyboardInterrupt, EOFError):
            break

def run_focus_group_demo():
    print("\n[*] Initializing 4-Persona Synthetic Focus Group on StrideOne S2...")
    simulator = FocusGroupSimulator()
    result = simulator.run_discussion(PRODUCT_DEFAULT)
    
    print("\n" + "="*75)
    print(f"  SYNTHETIC FOCUS GROUP TRANSCRIPT: {result['product_evaluated']} (₹{PRODUCT_DEFAULT['price_inr']:,})")
    print("="*75)

    for r in result['rounds_transcript']:
        print(f"\n>>> {r['moderator_prompt']}")
        for resp in r['persona_responses']:
            print(f"  [{resp['speaker']}]: \"{resp['statement']}\"")

    print("\n" + "-"*75)
    print("KEY CONSENSUS FINDINGS:")
    for c in result['key_consensus_findings']:
        print(f"  • {c}")

    print("\nKEY POINTS OF DIVERGENCE:")
    for d in result['key_points_of_divergence']:
        print(f"  • {d}")
    print("-"*75)

def run_evaluation_review_demo():
    retriever = PersonaRetriever()
    exemplars = retriever.get_exemplars()
    p = list(exemplars.values())[0]
    agent = QualitativePersonaAgent(p)
    review = agent.evaluate_product(PRODUCT_DEFAULT)
    eval_res = DualStageEvaluator.evaluate_consistency(review)

    print("\n" + "="*75)
    print(f"  STRUCTURED QUALITATIVE REVIEW (Section 16 Schema)")
    print("="*75)
    print(json.dumps(review, indent=2, ensure_ascii=False))
    print("\n" + "-"*75)
    print(f"Section 18 Consistency Tests: {'ALL PASSED' if eval_res['all_passed'] else 'WARNING'}")
    for k, v in eval_res['test_breakdown'].items():
        print(f"  {k}: {'PASS' if v else 'FAIL'}")
    print("-"*75)

def main():
    print_banner()
    if len(sys.argv) > 1:
        cmd = sys.argv[1].lower()
        if cmd == "focus_group":
            run_focus_group_demo()
            return
        elif cmd == "review":
            run_evaluation_review_demo()
            return
        elif cmd == "interview":
            interactive_interview()
            return

    print("\nChoose an option to test Stage 2 Qualitative Agent:")
    print("  [1] Interactive Persona Interview (Live Multi-Turn Chat)")
    print("  [2] Synthetic Focus Group Simulation (4 Diverse Personas Debate)")
    print("  [3] Structured Qualitative Review & Quality Evaluation")
    print("  [4] Exit")

    choice = input("\nEnter choice [1-4]: ").strip()
    if choice == "1":
        interactive_interview()
    elif choice == "2":
        run_focus_group_demo()
    elif choice == "3":
        run_evaluation_review_demo()
    else:
        print("Exiting.")

if __name__ == "__main__":
    main()
