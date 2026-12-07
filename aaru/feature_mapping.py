"""
AARU Layer 3: Model Feature Mapping & Normalization Engine.
Translates raw user attributes, dynamic taxonomy selections, and technical specs
into normalized continuous features for the Two-Tower Neural Network,
and rich contextual dossiers for Stage 2 Qualitative Persona Agents & LLM Focus Groups.
"""

from typing import Dict, Any, List, Optional
import numpy as np

class ModelFeatureMappingEngine:
    """
    Transforms multi-layered product inputs into:
    1. Quantitative inputs for PyTorch Two-Tower Network (Stage 1).
    2. Economic constraints for ConsumerEconomicsEngine (DMU & Payment mix).
    3. Contextual dossiers for Qualitative Persona Agents & Gemini Grounding (Stage 2).
    """

    @staticmethod
    def map_to_simulation_product(
        name: str,
        brand: str,
        industry: str,
        category: str,
        subcategory: str,
        selling_price: float,
        price_range_min: float,
        price_range_max: float,
        description: str,
        target_audience: Dict[str, Any],
        technical_specs: Dict[str, Any],
        business_context: Dict[str, Any]
    ) -> Dict[str, Any]:
        """
        Maps collected taxonomy and dynamic attributes into standardized product dictionary.
        """
        clean_price = max(float(selling_price), 1.0)
        p_min = max(float(price_range_min), 1.0) if price_range_min else clean_price * 0.8
        p_max = max(float(price_range_max), p_min) if price_range_max else clean_price * 1.3

        similar_product = business_context.get("similar_product_in_market", "").strip()
        rival_competitors = business_context.get("rival_competitors", "").strip()
        launch_timing = business_context.get("launch_context_or_festival", "").strip()
        primary_usp = business_context.get("usp", "").strip()
        key_benefits = business_context.get("key_benefits", "").strip()
        purchase_barriers = business_context.get("purchase_barriers", "").strip()
        sales_channels = business_context.get("primary_channels", ["Online D2C / Marketplaces"])
        novelty_level = business_context.get("novelty_level", "Incremental Upgrade")

        # Compile rich specification string for NLP and LLM grounding
        spec_lines = []
        for k, v in technical_specs.items():
            if str(v).strip():
                spec_lines.append(f"{k}: {v}")
        spec_summary = "; ".join(spec_lines)

        # Extended rich description for Stage 2 agents
        rich_description = (
            f"{description.strip()}\n"
            f"Brand: {brand} | Industry: {industry} | Subcategory: {subcategory}\n"
            f"Key Specs: {spec_summary}\n"
            f"USP: {primary_usp}\n"
            f"Target Price Bracket: ₹{p_min:,.0f} - ₹{p_max:,.0f} (Targeting ₹{clean_price:,.0f})\n"
            f"Existing Market Benchmark / Similar SKU: {similar_product or 'First-of-its-kind in category'}\n"
            f"Market Threat / Competitors: {rival_competitors or 'Standard Category Substitutes'}\n"
            f"Launch Timing / Seasonal Window: {launch_timing or 'Standard Fiscal Launch'}\n"
            f"Distribution: {', '.join(sales_channels) if isinstance(sales_channels, list) else str(sales_channels)}"
        )

        product_dict = {
            "name": name.strip() or f"{brand} {subcategory}",
            "brand": brand.strip(),
            "industry": industry,
            "category": category,
            "subcategory": subcategory,
            "price_inr": clean_price,
            "price_range_min": p_min,
            "price_range_max": p_max,
            "novelty": novelty_level,
            "description": rich_description,
            "specs": technical_specs,
            "target_audience": target_audience,
            "business_context": business_context,
            "similar_existing_product": similar_product,
            "rival_competitors": rival_competitors,
            "launch_context": launch_timing,
            "usp": primary_usp,
            "key_benefits": key_benefits,
            "purchase_barriers": purchase_barriers,
            "sales_channels": sales_channels
        }

        return product_dict

    @staticmethod
    def extract_custom_price_curve_points(p_min: float, proposed_price: float, p_max: float) -> List[float]:
        """
        Derives an elastic pricing evaluation curve anchored to the user's target price range.
        """
        low = min(p_min, proposed_price * 0.7)
        high = max(p_max, proposed_price * 1.4)
        
        points = [
            round(low),
            round(low + (proposed_price - low) * 0.5),
            round(proposed_price * 0.9),
            round(proposed_price),
            round(proposed_price * 1.15),
            round(proposed_price + (high - proposed_price) * 0.5),
            round(high)
        ]
        return sorted(list(set(points)))
