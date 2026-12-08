import numpy as np
import pandas as pd
from typing import Dict, Any, List, Optional, Union

class MarketDynamicsEngine:
    """
    Pillars 3, 4 & 5: Advanced Strategic Market Intelligence.
    Pillar 3: Temporal Bass Diffusion & S-Curve Market Penetration.
    Pillar 4: Go-To-Market (GTM) Channel Allocation & Payment Mix.
    Pillar 5: Revenue Maximization Frontier (Price Elasticity & Optimal Revenue Curve).
    """

    # -------------------------------------------------------------------------
    # PILLAR 3: TEMPORAL BASS DIFFUSION ADOPTION
    # -------------------------------------------------------------------------
    @staticmethod
    def simulate_temporal_adoption(
        base_intent_pct: float,
        novelty: str = "Incremental Upgrade",
        category: str = "General",
        nps_score: float = 30.0
    ) -> Dict[str, Any]:
        """
        Simulates 24-month consumer adoption S-Curve using Frank Bass's Diffusion of Innovation Model.
        Parameters of innovation (p) and imitation (q) are dynamically derived from novelty tier
        and viral net promoter score (NPS).
        """
        nov = str(novelty).lower()
        if "breakthrough" in nov or "disruptive" in nov:
            novelty_factor = 0.85
        elif "incremental" in nov or "upgrade" in nov:
            novelty_factor = 0.45
        else:
            novelty_factor = 0.15
            
        p = float(np.clip(0.045 - 0.030 * novelty_factor, 0.012, 0.050))
        nps_factor = float(np.clip((nps_score + 20.0) / 100.0, 0.1, 1.0))
        q = float(np.clip(0.20 + 0.20 * novelty_factor + 0.12 * nps_factor, 0.20, 0.55))
        
        m = max(float(base_intent_pct) / 100.0, 0.01)
        
        months = [1, 2, 3, 6, 9, 12, 18, 24]
        timeline = []
        
        prev_cum = 0.0
        for t in months:
            t_scaled = t / 4.0
            exp_term = float(np.exp(-(p + q) * t_scaled))
            denom = max(1.0 + (q / max(p, 1e-6)) * exp_term, 1e-6)
            cum_fraction = (1.0 - exp_term) / denom
            cum_adoption = round(float(m * cum_fraction * 100.0), 2)
            monthly_new = round(float(max(cum_adoption - prev_cum, 0.0)), 2)
            prev_cum = cum_adoption
            
            timeline.append({
                "month": t,
                "cumulative_adoption_pct": cum_adoption,
                "incremental_new_buyers_pct": monthly_new,
                "adoption_phase": "Early Adopters" if t <= 3 else ("Early Majority" if t <= 12 else "Late Majority")
            })
            
        t_peak_calc = max(int(round((np.log(max(q / p, 1.01)) / (p + q)) * 4.0)), 2)
        peak_month = min(max(t_peak_calc, 2), 12)
        
        return {
            "diffusion_model": "Bass S-Curve Diffusion",
            "innovation_coeff_p": round(p, 4),
            "imitation_coeff_q": round(q, 4),
            "peak_growth_month": peak_month,
            "ultimate_market_ceiling_pct": round(m * 100.0, 1),
            "adoption_timeline_24m": timeline
        }

    # -------------------------------------------------------------------------
    # PILLAR 4: GTM CHANNEL ALLOCATION & PAYMENT MIX
    # -------------------------------------------------------------------------
    @staticmethod
    def recommend_gtm_strategy(personas_sample: Union[List[Dict[str, Any]], pd.DataFrame], product: Dict[str, Any]) -> Dict[str, Any]:
        """
        Calculates optimal omnichannel distribution split and customer payment mix
        dynamically derived from the actual demographic traits, shopping habits, and ticket size of the audience sample.
        Zero hardcoded percentage tables.
        """
        from .consumer_economics import ConsumerEconomicsEngine
        
        price = max(float(product.get("price_inr", 2999)), 1.0)
        cat = str(product.get("category", "")).lower()
        prod_name = str(product.get("name", "")).lower()

        if isinstance(personas_sample, pd.DataFrame):
            n = max(len(personas_sample), 1)
            avg_online = float(pd.to_numeric(personas_sample.get("online_shopping_pct", 50), errors="coerce").fillna(50).mean()) / 100.0
            high_income_ratio = float((pd.to_numeric(personas_sample.get("income_inr", 500000), errors="coerce").fillna(500000) >= 500000).sum()) / n
            metro_set = {"delhi", "mumbai", "bengaluru", "hyderabad", "chennai", "kolkata", "pune", "ahmedabad", "gurugram", "noida"}
            city_col = personas_sample["city"].fillna("").astype(str).str.lower() if "city" in personas_sample else pd.Series([""] * n)
            tier1_ratio = float(city_col.isin(metro_set).sum()) / n
            risk_averse_ratio = float((pd.to_numeric(personas_sample.get("risk_taking", 50), errors="coerce").fillna(50) < 40).sum()) / n
        else:
            n = max(len(personas_sample), 1)
            avg_online = float(np.mean([float(p.get("online_shopping_pct", 50)) for p in personas_sample])) / 100.0
            high_income_ratio = sum(1 for p in personas_sample if float(p.get("income_inr", 500000)) >= 500000) / n
            tier1_ratio = sum(1 for p in personas_sample if any(m in str(p.get("city", "")).lower() for m in ["delhi", "mumbai", "bengaluru", "hyderabad", "chennai", "kolkata", "pune", "ahmedabad", "gurugram", "noida"])) / n
            risk_averse_ratio = sum(1 for p in personas_sample if float(p.get("risk_taking", 50)) < 40) / n
        
        consumable_idx = ConsumerEconomicsEngine.get_consumable_index(cat, prod_name)
        is_emi_applicable = ConsumerEconomicsEngine.is_emi_applicable_category(cat, price, prod_name)
        
        raw_qc = float(np.clip(1.8 * consumable_idx * np.exp(-price / 600.0) * (0.5 + tier1_ratio), 0.05, 3.0)) if price <= 1200.0 else 0.02
        raw_d2c = float(np.clip(1.2 * avg_online * (0.8 + 0.4 * (1.0 if price >= 1500.0 else 0.5)), 0.1, 2.5))
        raw_ecom = float(np.clip(1.5 * avg_online * (1.0 - np.clip(price / 150000.0, 0.0, 0.8)), 0.2, 3.0))
        raw_offline = float(np.clip(1.4 * (1.0 - avg_online * 0.7) + 1.2 * np.clip(price / 30000.0, 0.0, 2.5), 0.15, 3.5))
        
        raw_channels = {
            "Horizontal E-Commerce (Amazon / Flipkart / Marketplace)": raw_ecom,
            "Brand D2C Website (Discovery & Direct Offers)": raw_d2c,
            "Offline Retail & Experience Stores": raw_offline
        }
        if raw_qc > 0.15:
            raw_channels["Quick-Commerce (Blinkit / Zepto / Instamart)"] = raw_qc
            
        total_ch = sum(raw_channels.values())
        channels = {k: round((v / total_ch) * 100.0, 1) for k, v in raw_channels.items()}
        
        raw_payments = {}
        if not is_emi_applicable:
            raw_upi = 0.50 + 0.35 * (1.0 - np.clip(price / 5000.0, 0.0, 0.6))
            raw_cod = 0.15 + 0.30 * risk_averse_ratio * np.clip(1.0 - price / 8000.0, 0.1, 1.0)
            raw_card = 0.10 + 0.25 * high_income_ratio
            raw_payments["UPI (Instant UPI / QR / NetBanking)"] = float(raw_upi)
            raw_payments["Cash on Delivery (COD)"] = float(raw_cod)
            raw_payments["Credit/Debit Card (Direct Lump-Sum)"] = float(raw_card)
        else:
            raw_upi = float(0.30 * (1.0 - np.clip(price / 80000.0, 0.0, 0.7)))
            raw_emi = float(0.35 + 0.40 * high_income_ratio + 0.30 * np.clip(price / 50000.0, 0.0, 1.0))
            raw_card = float(0.15 + 0.15 * high_income_ratio)
            raw_cod = 0.08 if price <= 25000.0 else 0.02
            raw_payments["Credit Card / NBFC Financed EMI"] = raw_emi
            raw_payments["UPI (Instant Full Payment)"] = raw_upi
            raw_payments["Debit Card / NetBanking"] = raw_card
            raw_payments["Pay on Delivery / COD"] = raw_cod
            
        total_pay = sum(raw_payments.values())
        payments = {k: round((v / total_pay) * 100.0, 1) for k, v in raw_payments.items()}
        
        if raw_qc > 0.8:
            driver = "Quick-Commerce 10-Minute Impulse Trial"
        elif consumable_idx > 0.5:
            driver = "D2C Sampling Discovery Packs & Social Reviews"
        elif price <= 25000.0:
            driver = "Horizontal E-Commerce Reviews & Digital Influencers"
        else:
            driver = "Exclusive Brand Showroom Experience & EMI Test-Drive"
            
        return {
            "optimal_distribution_channels": channels,
            "recommended_payment_methods": payments,
            "primary_acquisition_driver": driver
        }

    # -------------------------------------------------------------------------
    # PILLAR 5: REVENUE MAXIMIZATION FRONTIER (P * Q)
    # -------------------------------------------------------------------------
    @staticmethod
    def calculate_revenue_frontier(
        predictor: Any,
        personas_sample: Union[List[Dict[str, Any]], pd.DataFrame],
        product: Dict[str, Any],
        custom_price_points: Optional[List[float]] = None,
    ) -> Dict[str, Any]:
        """
        Sweeps granular price points to discover the exact launch price that MAXIMIZES Total Market Gross Revenue (P * Q).
        Supports Pandas DataFrames directly via vectorized Two-Tower scoring.
        """
        base_price = max(float(product.get("price_inr", 2999)), 1.0)
        
        if custom_price_points:
            tested_set = {max(round(float(x), 2), 1.0) for x in custom_price_points}
            tested_set.add(round(base_price, 2))
            bench_med = product.get("live_market_median")
            if isinstance(bench_med, (int, float)) and 0.4 * base_price <= float(bench_med) <= 1.8 * base_price:
                tested_set.add(max(round(float(bench_med), 2), 1.0))
            tested_prices = sorted(tested_set)
            if len(tested_prices) > 7:
                idxs = np.linspace(0, len(tested_prices) - 1, 7, dtype=int)
                picked = {tested_prices[i] for i in idxs} | {round(base_price, 2)}
                tested_prices = sorted(picked)[:7]
        else:
            multipliers = [0.55, 0.72, 0.88, 1.00, 1.15, 1.35, 1.60]
            tested_prices = sorted(list(set(max(round(base_price * m), 1.0) for m in multipliers)))
        
        curve = []
        max_revenue = -1.0
        optimal_rev_price = base_price
        
        max_volume = -1.0
        optimal_vol_price = base_price
        
        is_df = isinstance(personas_sample, pd.DataFrame)
        for p_val in tested_prices:
            p_dict = dict(product)
            p_dict["price_inr"] = p_val
            
            if is_df and hasattr(predictor, "predict_dataframe_vectorized"):
                vec = predictor.predict_dataframe_vectorized(personas_sample, p_dict)
                mean_intent = float(np.nan_to_num(np.mean(vec["purchase_intent"]), nan=0.0)) if vec.get("count", 0) > 0 else 0.0
            else:
                preds = predictor.predict_batch(personas_sample, p_dict)
                if not preds:
                    mean_intent = 0.0
                else:
                    mean_intent = float(np.nan_to_num(np.mean([x["purchase_intent"] for x in preds]), nan=0.0))
            
            # Revenue Index = Price * Intent (Proxy for P * Q)
            rev_index = p_val * (mean_intent / 100.0)
            
            if rev_index > max_revenue:
                max_revenue = rev_index
                optimal_rev_price = p_val
                
            if mean_intent > max_volume:
                max_volume = mean_intent
                optimal_vol_price = p_val
                
            curve.append({
                "price_inr": p_val,
                "price_multiplier": round(p_val / base_price, 2),
                "purchase_intent_pct": round(mean_intent, 2),
                "revenue_index": round(rev_index, 1)
            })
            
        # Arc Price Elasticity spanning the neighborhood around base_price
        elasticity = -0.95
        if len(curve) >= 2:
            closest_idx = min(range(len(curve)), key=lambda i: abs(curve[i]["price_inr"] - base_price))
            lo_idx = max(0, closest_idx - 1)
            hi_idx = min(len(curve) - 1, closest_idx + 1)
            if hi_idx == lo_idx and len(curve) >= 2:
                lo_idx, hi_idx = 0, len(curve) - 1
            p0 = curve[lo_idx]["price_inr"]
            p1 = curve[hi_idx]["price_inr"]
            q0 = max(curve[lo_idx]["purchase_intent_pct"], 0.1)
            q1 = max(curve[hi_idx]["purchase_intent_pct"], 0.1)
            p_mid = (p0 + p1) / 2.0
            q_mid = (q0 + q1) / 2.0
            dp = (p1 - p0) / max(p_mid, 1.0)
            dq = (q1 - q0) / max(q_mid, 0.1)
            if dp > 1e-6:
                raw_el = dq / dp
                if np.isfinite(raw_el):
                    elasticity = round(float(np.clip(raw_el, -10.0, 5.0)), 2)

        abs_el = abs(elasticity)
        if abs_el >= 1.0:
            el_verdict = "Elastic (Volume sensitive to price increases)"
        elif abs_el >= 0.45:
            el_verdict = "Moderately Elastic (Balanced margin vs volume tradeoff)"
        else:
            el_verdict = "Inelastic (Brand commands pricing power)"
                
        return {
            "optimal_revenue_launch_price_inr": optimal_rev_price,
            "optimal_volume_penetration_price_inr": optimal_vol_price,
            "local_price_elasticity_ep": elasticity,
            "elasticity_verdict": el_verdict,
            "revenue_frontier_curve": curve
        }
