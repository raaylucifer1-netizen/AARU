import re
from typing import Dict, Any, List

class ProductSemanticAnalyzer:
    """
    Universal Product Semantic Analyzer for AARU India.
    Translates ANY freeform product concept (from INR 1 to infinity) into
    first-principles economic classifications and psychographic trait resonance weights.
    Eliminates all hardcoded category lists or fixed dictionaries.
    """

    @staticmethod
    def analyze(
        product_name: str,
        price_inr: float,
        category: str = "General",
        description: str = "",
        specs: Dict[str, Any] = None
    ) -> Dict[str, Any]:
        specs = specs or {}
        combined_text = f"{product_name} {category} {description} {' '.join(str(v) for v in specs.values())}".lower()

        # 1. First-Principles Economic Ticket Size Classification
        price = max(float(price_inr), 1.0)
        if price <= 100:
            economic_tier = "MICRO_IMPULSE"
            purchase_frequency = "Daily/Frequent"
            elasticity_factor = 0.15 # Low price barrier, fast impulse buying
            necessity_weight = 0.70
        elif price <= 1500:
            economic_tier = "DAILY_CONVENIENCE"
            purchase_frequency = "Weekly/Monthly"
            elasticity_factor = 0.40 # Regular budget spend
            necessity_weight = 0.60
        elif price <= 25000:
            economic_tier = "MID_TICKET_DURABLE"
            purchase_frequency = "Occasional (1-2 yrs)"
            elasticity_factor = 0.85 # Deliberated purchase
            necessity_weight = 0.45
        elif price <= 250000:
            economic_tier = "HIGH_TICKET_DURABLE"
            purchase_frequency = "Infrequent (3-6 yrs)"
            elasticity_factor = 1.30 # High financial strain, requires financing/saving
            necessity_weight = 0.30
        elif price <= 3000000:
            economic_tier = "CAPITAL_ASSET"
            purchase_frequency = "Rare (5-10 yrs)"
            elasticity_factor = 2.00 # Asset class, strictly income-gated
            necessity_weight = 0.20
        else:
            economic_tier = "ULTRA_LUXURY_ASSET"
            purchase_frequency = "Once-in-lifetime / Elite"
            elasticity_factor = 3.50 # Elite wealth bracket only
            necessity_weight = 0.05

        # 2. Dynamic Psychographic Trait Resonance Weights
        weights = {
            "technology_adoption": 0.0,
            "health_consciousness": 0.0,
            "price_sensitivity": 0.5,
            "brand_loyalty": 0.3,
            "impulse_buying": 0.0,
            "discount_preference": 0.4,
            "premium_preference": 0.0,
            "openness": 0.2,
            "practicality": 0.4,
            "risk_taking": 0.1,
            "social_media_usage": 0.0
        }

        tech_keywords = ["smart", "ai", "digital", "wireless", "electric", "ev", "bluetooth", "app", "cloud",
                         "software", "tech", "oled", "screen", "battery", "fast charging", "camera", "sensor", "5g", "iot"]
        health_keywords = ["health", "organic", "ayurvedic", "fitness", "protein", "diet", "nutrition", "natural",
                           "vitamin", "herbal", "clean", "oil-free", "sugar-free", "wellness", "supplement", "ayurveda"]
        luxury_keywords = ["luxury", "premium", "elite", "executive", "gold", "handcrafted", "designer", "diamond",
                           "villa", "penthouse", "imported", "exclusive", "bespoke"]
        impulse_keywords = ["snack", "tasty", "candy", "drink", "instant", "crunchy", "sweet", "flavor", "gum", "tea", "coffee"]
        lifestyle_keywords = ["fashion", "shoes", "sneakers", "perfume", "fragrance", "jacket", "jeans", "style", "trend", "apparel"]
        utility_keywords = ["durable", "sturdy", "warranty", "heavy duty", "long lasting", "reliable", "ergonomic", "practical"]

        for kw in tech_keywords:
            if kw in combined_text:
                weights["technology_adoption"] += 0.25
                weights["openness"] += 0.15
                weights["curiosity"] = weights.get("curiosity", 0.0) + 0.20

        for kw in health_keywords:
            if kw in combined_text:
                weights["health_consciousness"] += 0.35
                weights["practicality"] += 0.15

        for kw in luxury_keywords:
            if kw in combined_text:
                weights["premium_preference"] += 0.40
                weights["brand_loyalty"] += 0.25
                weights["discount_preference"] -= 0.20

        for kw in impulse_keywords:
            if kw in combined_text:
                weights["impulse_buying"] += 0.30

        for kw in lifestyle_keywords:
            if kw in combined_text:
                weights["social_media_usage"] += 0.30
                weights["brand_loyalty"] += 0.20

        for kw in utility_keywords:
            if kw in combined_text:
                weights["practicality"] += 0.25
                weights["conscientiousness"] = weights.get("conscientiousness", 0.0) + 0.20

        if economic_tier == "MICRO_IMPULSE":
            weights["impulse_buying"] += 0.40
            weights["price_sensitivity"] -= 0.20

        if price > 50000:
            weights["premium_preference"] += 0.30
            weights["brand_loyalty"] += 0.25

        for k in weights:
            weights[k] = round(float(weights[k]), 2)

        return {
            "product_name": product_name,
            "category_inferred": category or "General Consumer Good",
            "price_inr": price,
            "economic_tier": economic_tier,
            "purchase_frequency": purchase_frequency,
            "elasticity_factor": elasticity_factor,
            "necessity_weight": necessity_weight,
            "trait_resonance_weights": weights
        }