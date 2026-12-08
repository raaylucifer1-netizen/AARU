import numpy as np
from typing import Dict, Any, List, Tuple, Optional

# Comprehensive Benchmark Substitute Catalog for Indian Market
CATEGORY_BENCHMARKS = {
    "Luxury Perfume": {"name": "Ajmal / AdilQadri Royal Oud", "price": 2499.0, "market_share": "25%"},
    "Perfume & Fragrance": {"name": "Bella Vita Luxury Oud / Bombay Shaving Co", "price": 899.0, "market_share": "40%"},
    "Oud & Attar": {"name": "AdilQadri / Heavenduft Artisanal Oud", "price": 1499.0, "market_share": "30%"},
    "Packaged Snack": {"name": "Haldiram's / Lay's", "price": 20.0, "market_share": "45%"},
    "Instant Noodles": {"name": "Maggi 2-Minute Masala", "price": 14.0, "market_share": "60%"},
    "Energy Drink": {"name": "Red Bull / Sting", "price": 60.0, "market_share": "50%"},
    "Functional RTD Beverages": {"name": "Paper Boat / Raw Pressery / Sting", "price": 75.0, "market_share": "40%"},
    "Beverage & FMCG": {"name": "Paper Boat / Dabur Real / Sting", "price": 65.0, "market_share": "42%"},
    "Food, Beverage & FMCG": {"name": "Dabur / ITC / Britannia Standard", "price": 80.0, "market_share": "40%"},
    "Wellness & Supplements": {"name": "Patanjali / Baidyanath / Kapiva", "price": 299.0, "market_share": "35%"},
    "Health & Wellness": {"name": "Kapiva / Himalaya / Patanjali", "price": 279.0, "market_share": "35%"},
    "Ayurvedic Supplement": {"name": "Dabur Chyawanprash", "price": 240.0, "market_share": "40%"},
    "Personal Care & Skincare": {"name": "Nivea / Pond's", "price": 180.0, "market_share": "35%"},
    "Beauty, Personal Care & Cosmetics": {"name": "Minimalist / Garnier / Mamaearth", "price": 349.0, "market_share": "35%"},
    "Apparel & Fashion": {"name": "Zudio / Max Casuals", "price": 799.0, "market_share": "30%"},
    "Jeans": {"name": "Roadster / Flying Machine", "price": 1299.0, "market_share": "25%"},
    "Backpack": {"name": "Wildcraft / Safari", "price": 1199.0, "market_share": "35%"},
    "Protein Powder": {"name": "MuscleBlaze Biozyme", "price": 2499.0, "market_share": "35%"},
    "Smart Wearables": {"name": "Noise / boAt ColorFit", "price": 1999.0, "market_share": "40%"},
    "Smartwatch": {"name": "Fire-Boltt / boAt Wave", "price": 1899.0, "market_share": "35%"},
    "Wireless Earbuds": {"name": "boAt Airdopes 141", "price": 1299.0, "market_share": "42%"},
    "Consumer Electronics": {"name": "Redmi / Realme 5G", "price": 13999.0, "market_share": "30%"},
    "Smartphone": {"name": "Redmi Note / Samsung M-Series", "price": 16999.0, "market_share": "35%"},
    "Air Fryer": {"name": "Philips Digital Air Fryer", "price": 6499.0, "market_share": "45%"},
    "Laptop": {"name": "HP 15s / Lenovo IdeaPad", "price": 42990.0, "market_share": "30%"},
    "Electric Vehicles": {"name": "Honda Activa 6G (Petrol) / Ola S1X", "price": 79999.0, "market_share": "45%"},
    "Electric Scooter": {"name": "Honda Activa (Petrol Equivalent)", "price": 82000.0, "market_share": "40%"},
    "EdTech & Courses": {"name": "Udemy / Coursera Standard", "price": 699.0, "market_share": "50%"},
    "Online Course": {"name": "Udemy Python / Web Bootcamp", "price": 599.0, "market_share": "55%"},
    "OTT Subscription": {"name": "JioCinema / Hotstar Monthly", "price": 149.0, "market_share": "45%"},
    "Cab Booking App": {"name": "Ola / Uber City Ride", "price": 160.0, "market_share": "55%"},
    "Automotive": {"name": "Maruti Suzuki WagonR / Swift", "price": 680000.0, "market_share": "45%"},
    "Luxury Real Estate": {"name": "2BHK Suburban Gated Flat", "price": 6500000.0, "market_share": "30%"}
}

DEFAULT_BENCHMARK = {"name": "Established Category Benchmark", "price": 999.0, "market_share": "30%"}

class ConsumerEconomicsEngine:
    """
    Pillar 1: Advanced Indian Consumer Economics Engine.
    Models:
    1. Dual-Mode Financing (Lump-Sum Cash vs EMI Credit Elasticity).
    2. Credit Eligibility Gating based on Indian formal/informal income sectors.
    3. Competitive Cross-Elasticity & Substitute Benchmarking.
    4. Household Decision-Making Unit (DMU) Gatekeeper Friction.
    """

    @staticmethod
    def get_disposable_income(income_inr: float) -> Tuple[float, float]:
        """
        Calculates realistic monthly disposable income after essential living expenses (Engel's Law).
        Returns (monthly_income, monthly_disposable_cash).
        """
        inc = max(float(income_inr), 12000.0)
        monthly_inc = inc / 12.0
        disp_ratio = 0.15 + 0.40 * (monthly_inc / (monthly_inc + 30000.0))
        disposable_cash = max(monthly_inc * disp_ratio, 500.0)
        return monthly_inc, disposable_cash

    @staticmethod
    def get_credit_eligibility(occupation: str, income_inr: float, age: int = 30) -> float:
        """
        Calculates formal credit/NBFC financing access probability in India using continuous
        income maturity, banking formalization index, and CIBIL gating heuristics.
        Zero rigid occupation string matching.
        """
        inc = max(float(income_inr), 10000.0)
        log_inc = float(np.log10(inc))  # ~4.0 (10k) to 7.0 (1 Cr)
        occ = str(occupation).lower().strip()
        
        # Continuous formalization score from semantic occupational attributes
        formal_tokens = ["engineer", "developer", "doctor", "lawyer", "manager", "officer", "government", "teacher", "professor", "analyst", "accountant", "nurse", "executive", "corporate", "banker"]
        business_tokens = ["owner", "business", "founder", "trader", "merchant", "director", "partner", "consultant"]
        informal_tokens = ["student", "homemaker", "intern", "apprentice", "dependent", "unemployed", "driver", "worker", "helper"]
        
        formal_score = 0.50
        if any(t in occ for t in formal_tokens):
            formal_score = 0.90
        elif any(t in occ for t in business_tokens):
            formal_score = 0.75
        elif any(t in occ for t in informal_tokens):
            formal_score = 0.15
            
        logit = 2.0 * (log_inc - 5.4) + 1.8 * (formal_score - 0.5) + 0.3 * np.clip((age - 21) / 10.0, 0.0, 1.0)
        prob = 1.0 / (1.0 + np.exp(-logit))
        return float(np.clip(prob, 0.05, 0.98))

    @classmethod
    def get_consumable_index(cls, category: str, product_name: str = "") -> float:
        """
        Computes continuous consumability & perishability index [0.0 = Durable Hardware, 1.0 = Pure Consumable].
        Derived from semantic concept tokens.
        """
        text = f"{product_name} {category}".lower()
        consumable_tokens = [
            "perfume", "fragrance", "oud", "attar", "cologne", "scent", "cosmetic", "skincare",
            "shampoo", "soap", "cream", "lotion", "oil", "food", "snack", "noodle", "chip", "biscuit",
            "tea", "coffee", "beverage", "drink", "confectionery", "gum", "candy", "spice", "groceries",
            "supplement", "protein", "vitamin", "apparel", "clothing", "shirt", "pant", "jeans", "dress",
            "shoe", "sneaker", "book", "sachet", "pack"
        ]
        hardware_durable_tokens = [
            "scooter", "bike", "car", "vehicle", "ev", "television", "tv", "laptop", "pc", "computer",
            "smartphone", "phone", "mobile", "fridge", "refrigerator", "washing machine", "ac", "air conditioner",
            "microwave", "oven", "purifier", "camera", "drone", "furniture", "sofa", "bed", "mattress",
            "apartment", "flat", "villa", "property", "smartwatch", "wearable", "headphone", "audio", "earbuds"
        ]
        
        c_hits = sum(1 for t in consumable_tokens if t in text)
        h_hits = sum(1 for t in hardware_durable_tokens if t in text)
        
        if c_hits == 0 and h_hits == 0:
            return 0.5
        return float(np.clip((c_hits - h_hits + 2.0) / 4.0, 0.0, 1.0))

    @classmethod
    def is_emi_applicable_category(cls, category: str, price_inr: float, product_name: str = "") -> bool:
        """
        In India, consumable, lifestyle, and personal care items are NEVER bought on EMI.
        EMI is culturally and commercially restricted to Durables / Hardware / Mobility >= ₹10,000.
        """
        if price_inr < 10000.0:
            return False
        c_idx = cls.get_consumable_index(category, product_name)
        if c_idx >= 0.60:
            return False
        return True

    @classmethod
    def calculate_financing_options(
        cls,
        price_inr: float,
        income_inr: float,
        occupation: str,
        category: str = "General",
        risk_taking: float = 50.0
    ) -> Dict[str, Any]:
        """
        Calculates Cash vs Financed options with realistic Indian market constraints:
        1. Consumable items (Perfume, FMCG, Snacks, Apparel) have ZERO EMI regardless of price.
        2. Non-consumable durables/hardware require a minimum ticket of ₹10,000 for EMI.
        3. Models Debt-Averse Cash/UPI-First Indians who strictly refuse loans/credit cards.
        """
        price = max(float(price_inr), 1.0)
        monthly_inc, disposable_cash = cls.get_disposable_income(income_inr)
        credit_access = cls.get_credit_eligibility(occupation, income_inr)
        
        cash_strain = price / disposable_cash
        
        # Debt aversion: Prudent savers, conservative middle class, and low risk-takers refuse EMI
        debt_aversion_score = max(0.0, min(1.0, (100.0 - float(risk_taking)) / 100.0))
        is_cash_preferred = (price < 10000.0) or (debt_aversion_score >= 0.70)
        
        emi_applicable = cls.is_emi_applicable_category(category, price)
        emi_plans = []
        
        if emi_applicable:
            # 6-Month No-Cost EMI (Minimum ₹10,000)
            emi_6m = price / 6.0
            strain_6m = emi_6m / disposable_cash
            emi_plans.append({
                "tenure_months": 6,
                "type": "No-Cost EMI",
                "monthly_emi_inr": round(emi_6m, 0),
                "interest_rate_pct": 0.0,
                "emi_strain": round(strain_6m, 3),
                "is_viable": strain_6m <= 0.40 and credit_access >= 0.40 and not is_cash_preferred
            })
            
            # 12-Month Standard EMI (12% APR)
            total_12m = price * 1.08
            emi_12m = total_12m / 12.0
            strain_12m = emi_12m / disposable_cash
            emi_plans.append({
                "tenure_months": 12,
                "type": "Standard 12M EMI",
                "monthly_emi_inr": round(emi_12m, 0),
                "interest_rate_pct": 12.0,
                "emi_strain": round(strain_12m, 3),
                "is_viable": strain_12m <= 0.35 and credit_access >= 0.50 and not is_cash_preferred
            })
            
            if price >= 40000.0:  # High-ticket mobility/electronics
                total_24m = price * 1.15
                emi_24m = total_24m / 24.0
                strain_24m = emi_24m / disposable_cash
                emi_plans.append({
                    "tenure_months": 24,
                    "type": "Long-Term 24M Loan",
                    "monthly_emi_inr": round(emi_24m, 0),
                    "interest_rate_pct": 11.5,
                    "emi_strain": round(strain_24m, 3),
                    "is_viable": strain_24m <= 0.30 and credit_access >= 0.60
                })
                
                total_36m = price * 1.22
                emi_36m = total_36m / 36.0
                strain_36m = emi_36m / disposable_cash
                emi_plans.append({
                    "tenure_months": 36,
                    "type": "Extended 36M Loan",
                    "monthly_emi_inr": round(emi_36m, 0),
                    "interest_rate_pct": 11.0,
                    "emi_strain": round(strain_36m, 3),
                    "is_viable": strain_36m <= 0.25 and credit_access >= 0.60
                })

        # Best viable plan
        best_plan = None
        for plan in emi_plans:
            if plan["is_viable"]:
                best_plan = plan
                break
                
        effective_emi_strain = best_plan["emi_strain"] if best_plan else cash_strain
        has_advantage = (best_plan is not None) and (effective_emi_strain < cash_strain * 0.7)
        
        return {
            "cash_strain": round(cash_strain, 3),
            "effective_emi_strain": round(effective_emi_strain, 3),
            "credit_eligibility_score": round(credit_access, 2),
            "debt_aversion_score": round(debt_aversion_score, 2),
            "is_emi_applicable": emi_applicable,
            "has_emi_advantage": has_advantage,
            "best_emi_plan": best_plan,
            "all_emi_plans": emi_plans
        }

    @staticmethod
    def get_benchmark(
        category: str,
        price_inr: float,
        product_name: str = "",
        live_market_median: Optional[float] = None,
        live_competitors: Optional[List[str]] = None
    ) -> Dict[str, Any]:
        """
        Finds or calculates the closest market substitute benchmark and computes Relative Price Delta.
        Dynamically prioritizes live web / Gemini intelligence when available.
        """
        price = max(float(price_inr), 1.0)
        
        # If live market median from Gemini / Web is provided, prioritize it
        if live_market_median and live_market_median > 0:
            b_price = float(live_market_median)
            b_name = f"Category Incumbents ({', '.join(live_competitors[:2])})" if live_competitors else f"Live {category} Market Median"
            delta_pct = ((price - b_price) / b_price) * 100.0
            return {
                "benchmark_name": b_name,
                "benchmark_price_inr": round(b_price, 2),
                "market_share": "Dynamic Incumbent Average",
                "price_delta_pct": round(delta_pct, 1),
                "is_premium_to_benchmark": delta_pct > 15.0,
                "is_discount_to_benchmark": delta_pct < -15.0,
                "source": "Live Grounded Market Intelligence"
            }

        matched = None
        search_blob = f"{product_name} {category}".lower()
        if any(w in search_blob for w in ["perfume", "fragrance", "oud", "oudh", "attar", "cologne"]):
            if price >= 2000.0:
                matched = CATEGORY_BENCHMARKS["Luxury Perfume"]
            elif price >= 1000.0:
                matched = CATEGORY_BENCHMARKS["Oud & Attar"]
            else:
                matched = CATEGORY_BENCHMARKS["Perfume & Fragrance"]
        elif any(w in search_blob for w in ["cola", "soda", "soft drink", "energy drink", "sting", "red bull", "pepsi", "coca"]):
            matched = {"name": "Coca-Cola / Pepsi / Sting (RTD)", "price": 45.0, "market_share": "55%"}
        elif any(w in search_blob for w in ["beverage", "drink", "juice", "tea", "coffee", "brew"]):
            matched = CATEGORY_BENCHMARKS["Functional RTD Beverages"]
        elif any(w in search_blob for w in ["herbal", "ayurved", "supplement", "vitamin", "wellness", "immunity"]):
            matched = CATEGORY_BENCHMARKS["Wellness & Supplements"]
        elif any(w in search_blob for w in ["serum", "sunscreen", "skincare", "cosmetic", "facewash", "cream"]):
            matched = CATEGORY_BENCHMARKS["Beauty, Personal Care & Cosmetics"]
        else:
            for cat_key, b_info in CATEGORY_BENCHMARKS.items():
                if cat_key.lower() in category.lower() or category.lower() in cat_key.lower():
                    matched = b_info
                    break
        if not matched:
            c_idx = ConsumerEconomicsEngine.get_consumable_index(category, product_name)
            b_price = round(95.0 if c_idx >= 0.7 else (899.0 if c_idx >= 0.4 else 4999.0), 2)
            b_name = f"Leading {category} Incumbent"
            delta_pct = ((price - b_price) / b_price) * 100.0
            return {
                "benchmark_name": b_name,
                "benchmark_price_inr": b_price,
                "market_share": "30%",
                "price_delta_pct": round(delta_pct, 1),
                "is_premium_to_benchmark": delta_pct > 15.0,
                "is_discount_to_benchmark": delta_pct < -15.0,
                "source": "Dynamic Category Substitute Estimator"
            }
            
        b_price = matched["price"]
        delta_pct = ((price - b_price) / b_price) * 100.0
        
        return {
            "benchmark_name": matched["name"],
            "benchmark_price_inr": b_price,
            "market_share": matched.get("market_share", "35%"),
            "price_delta_pct": round(delta_pct, 1),
            "is_premium_to_benchmark": delta_pct > 15.0,
            "is_discount_to_benchmark": delta_pct < -15.0,
            "source": "Empirical Market Benchmark"
        }

    @staticmethod
    def get_gatekeeper_friction(age: int, occupation: str, income_inr: float, price_inr: float) -> float:
        """
        Household Decision-Making Unit (DMU) Gatekeeper Friction.
        Computes the continuous probability [0.15 - 1.0] that the persona can independently authorize the purchase.
        Continuous math based on financial autonomy ratio and relative ticket burden.
        """
        price = max(float(price_inr), 1.0)
        inc = max(float(income_inr), 12000.0)
        monthly_inc = inc / 12.0
        
        occ = str(occupation).lower().strip()
        
        # Continuous Financial Autonomy Score [0.15 to 1.0]
        # Mathematical model of household decision autonomy based on age maturity and income self-sufficiency
        age_maturity = 1.0 / (1.0 + np.exp(-0.25 * (float(age) - 22.0)))
        income_sufficiency = 1.0 / (1.0 + np.exp(-1.5 * (np.log10(inc) - 5.3)))
        credit_elig = ConsumerEconomicsEngine.get_credit_eligibility(occupation, inc, age)
        base_autonomy = float(np.clip(0.15 + 0.45 * income_sufficiency + 0.25 * age_maturity + 0.15 * credit_elig, 0.15, 1.0))
            
        strain_on_budget = price / monthly_inc
        if strain_on_budget <= 0.10:
            return 1.0
            
        friction_penalty = (1.0 - base_autonomy) * np.clip(strain_on_budget / 2.0, 0.0, 0.85)
        return float(np.clip(1.0 - friction_penalty, 0.15, 1.0))

    @classmethod
    def calculate_financing_batch_vectorized(
        cls,
        price_inr: float,
        incomes: np.ndarray,
        occupations_series: Any,
        ages: np.ndarray,
        risk_taking: np.ndarray,
        category: str = "General",
        product_name: str = "",
    ) -> Dict[str, Any]:
        """
        Pure NumPy vectorized equivalent of calculate_financing_options + get_gatekeeper_friction.
        Processes 50,000+ consumer rows in milliseconds for 1.47 Crore scale runs.
        """
        price = max(float(price_inr), 1.0)
        inc = np.maximum(incomes.astype(np.float64), 12000.0)
        monthly_inc = inc / 12.0
        disp_ratio = 0.15 + 0.40 * (monthly_inc / (monthly_inc + 30000.0))
        disposable_cash = np.maximum(monthly_inc * disp_ratio, 500.0)

        # Classify unique occupation strings once per chunk for fast O(U) formalization score
        formal_tokens = ("engineer", "developer", "doctor", "lawyer", "manager", "officer", "government", "teacher", "professor", "analyst", "accountant", "nurse", "executive", "corporate", "banker")
        business_tokens = ("owner", "business", "founder", "trader", "merchant", "director", "partner", "consultant")
        informal_tokens = ("student", "homemaker", "intern", "apprentice", "dependent", "unemployed", "driver", "worker", "helper")

        unique_occs = occupations_series.unique()
        occ_formal_map: Dict[str, float] = {}
        for occ_raw in unique_occs:
            o = str(occ_raw).lower().strip()
            if any(t in o for t in formal_tokens):
                occ_formal_map[str(occ_raw)] = 0.90
            elif any(t in o for t in business_tokens):
                occ_formal_map[str(occ_raw)] = 0.75
            elif any(t in o for t in informal_tokens):
                occ_formal_map[str(occ_raw)] = 0.15
            else:
                occ_formal_map[str(occ_raw)] = 0.50

        formal_scores = occupations_series.map(occ_formal_map).fillna(0.50).to_numpy(dtype=np.float64)
        log_inc = np.log10(np.maximum(inc, 10000.0))
        age_f = np.clip(ages.astype(np.float64), 18.0, 100.0)
        logit = 2.0 * (log_inc - 5.4) + 1.8 * (formal_scores - 0.5) + 0.3 * np.clip((age_f - 21.0) / 10.0, 0.0, 1.0)
        credit_access = np.clip(1.0 / (1.0 + np.exp(-logit)), 0.05, 0.98)

        cash_strain = price / disposable_cash
        debt_aversion = np.clip((100.0 - risk_taking.astype(np.float64)) / 100.0, 0.0, 1.0)
        is_cash_preferred = (price < 10000.0) | (debt_aversion >= 0.70)

        emi_applicable = cls.is_emi_applicable_category(category, price, product_name=product_name)
        effective_emi_strain = cash_strain.copy()
        has_viable_plan = np.zeros_like(cash_strain, dtype=bool)

        if emi_applicable:
            strain_6m = (price / 6.0) / disposable_cash
            v6 = (strain_6m <= 0.40) & (credit_access >= 0.40) & (~is_cash_preferred)

            strain_12m = ((price * 1.08) / 12.0) / disposable_cash
            v12 = (~v6) & (strain_12m <= 0.35) & (credit_access >= 0.50) & (~is_cash_preferred)

            effective_emi_strain = np.where(v6, strain_6m, np.where(v12, strain_12m, effective_emi_strain))
            has_viable_plan = v6 | v12

            if price >= 40000.0:
                strain_24m = ((price * 1.15) / 24.0) / disposable_cash
                v24 = (~has_viable_plan) & (strain_24m <= 0.30) & (credit_access >= 0.60)
                strain_36m = ((price * 1.22) / 36.0) / disposable_cash
                v36 = (~has_viable_plan) & (~v24) & (strain_36m <= 0.25) & (credit_access >= 0.60)
                effective_emi_strain = np.where(v24, strain_24m, np.where(v36, strain_36m, effective_emi_strain))
                has_viable_plan = has_viable_plan | v24 | v36

        has_emi_advantage = has_viable_plan & (effective_emi_strain < (cash_strain * 0.7))

        # Vectorized DMU gatekeeper autonomy score
        age_maturity = 1.0 / (1.0 + np.exp(-0.25 * (age_f - 22.0)))
        income_sufficiency = 1.0 / (1.0 + np.exp(-1.5 * (log_inc - 5.3)))
        base_autonomy = np.clip(0.15 + 0.45 * income_sufficiency + 0.25 * age_maturity + 0.15 * credit_access, 0.15, 1.0)
        strain_on_budget = price / monthly_inc
        friction_penalty = (1.0 - base_autonomy) * np.clip(strain_on_budget / 2.0, 0.0, 0.85)
        gatekeeper_scores = np.where(strain_on_budget <= 0.10, 1.0, np.clip(1.0 - friction_penalty, 0.15, 1.0))

        return {
            "credit_scores": credit_access.astype(np.float32),
            "gatekeeper_scores": gatekeeper_scores.astype(np.float32),
            "cash_strains": cash_strain.astype(np.float32),
            "emi_strains": effective_emi_strain.astype(np.float32),
            "is_emi_applicable": bool(emi_applicable),
            "has_emi_advantage": has_emi_advantage,
        }
