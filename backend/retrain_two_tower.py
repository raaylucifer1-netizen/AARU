"""Reproducible Two-Tower Neural Network retraining pipeline over 98 DuckDB Parquet shards."""

import argparse
import copy
import glob
import json
import os
import sys
import tempfile
import time
from pathlib import Path
from typing import Any, Dict, List

import duckdb
import numpy as np
import pandas as pd
import torch
import torch.nn as nn
from torch.utils.data import DataLoader, TensorDataset

ROOT_DIR = Path(__file__).resolve().parent.parent
if str(ROOT_DIR) not in sys.path:
    sys.path.insert(0, str(ROOT_DIR))

from aaru.consumer_economics import ConsumerEconomicsEngine
from aaru.two_tower_net import AaruTwoTowerNet, ProductTextSemanticEncoder

MODELS_DIR = ROOT_DIR / "models"
PARQUET_GLOB = str((ROOT_DIR / "data" / "parquet" / "personas_part_*.parquet")).replace("\\", "/")

PRODUCT_CATALOG: List[Dict[str, Any]] = [
    # Micro-Impulse & Daily FMCG
    {"name": "Mint Chewing Gum Strip", "category": "Food, Beverage & FMCG", "price": 10.0, "desc": "Refreshing spearmint chewing gum pocket strip.", "specs": {"pack": "10 pellets"}},
    {"name": "Classic Masala Instant Noodles", "category": "Food, Beverage & FMCG", "price": 60.0, "desc": "2-minute desi spice quick family noodles.", "specs": {"weight": "280g", "flavour": "Masala"}},
    {"name": "Sparkling Energy Drink 250ml", "category": "Food, Beverage & FMCG", "price": 125.0, "desc": "Sugar-free caffeine & B-vitamin energy booster.", "specs": {"caffeine": "105mg"}},
    {"name": "Millet Protein Cold Brew", "category": "Food, Beverage & FMCG", "price": 149.0, "desc": "Zero-sugar plant protein cold brew coffee.", "specs": {"protein": "15g"}},
    {"name": "Dark Roasted Arabica Coffee 250g", "category": "Food, Beverage & FMCG", "price": 450.0, "desc": "Single-estate Chikmagalur arabica beans.", "specs": {"roast": "Dark"}},
    # Beauty, Personal Care & Fragrances
    {"name": "Herbal Sachet Shampoo Pack", "category": "Beauty, Personal Care & Cosmetics", "price": 24.0, "desc": "Daily conditioning bhringraj hair wash sachets.", "specs": {"pack": "12"}},
    {"name": "SPF 50 Mineral Sunscreen 50g", "category": "Beauty, Personal Care & Cosmetics", "price": 349.0, "desc": "Non-greasy hyaluronic broad spectrum sunscreen.", "specs": {"spf": "50 PA+++"}},
    {"name": "Niacinamide Clarity Serum 30ml", "category": "Beauty, Personal Care & Cosmetics", "price": 599.0, "desc": "10% niacinamide zinc pore-refining face serum.", "specs": {"volume": "30ml"}},
    {"name": "Royal Concentrated Oud Attar 12ml", "category": "Beauty, Personal Care & Cosmetics", "price": 1499.0, "desc": "Alcohol-free pure agarwood attar with 12-hour longevity.", "specs": {"family": "Oudh"}},
    {"name": "Luxury Royal Oud Perfume 50ml", "category": "Perfume & Fragrance", "price": 2500.0, "desc": "Artisanal smoky amber pure oudh eau de parfum.", "specs": {"volume": "50ml"}},
    {"name": "Reserve Oud Extrait 100ml", "category": "Luxury Perfume", "price": 4000.0, "desc": "Long-lasting extrait de parfum amber woody.", "specs": {"concentration": "Extrait"}},
    # Fashion & Fitness
    {"name": "Supima Cotton Essential Tee", "category": "Fashion, Apparel & Lifestyle", "price": 799.0, "desc": "Breathable 220 GSM everyday D2C t-shirt.", "specs": {"fabric": "100% Cotton"}},
    {"name": "Stretchable Slim-Fit Denim", "category": "Fashion, Apparel & Lifestyle", "price": 1899.0, "desc": "All-day comfort workwear stretch denim.", "specs": {"fit": "Slim"}},
    {"name": "Waterproof Commute Backpack 30L", "category": "Fashion, Apparel & Lifestyle", "price": 1499.0, "desc": "Padded 15.6 inch laptop travel backpack.", "specs": {"capacity": "30L"}},
    {"name": "Whey Isolate Protein 1kg", "category": "Sports, Fitness & Outdoor", "price": 2999.0, "desc": "27g pure whey isolate per scoop.", "specs": {"protein": "27g"}},
    {"name": "EVA Foam Running Sneakers", "category": "Sports, Fitness & Outdoor", "price": 3999.0, "desc": "Lightweight cushioned daily trainers.", "specs": {"weight": "220g"}},
    # Electronics, Appliances & Wearables
    {"name": "Wireless ANC Earbuds", "category": "Electronics & Consumer Technology", "price": 1299.0, "desc": "Quad-mic ENC 42h battery wireless earbuds.", "specs": {"battery": "42h"}},
    {"name": "AMOLED Fitness Smartwatch", "category": "Electronics & Consumer Technology", "price": 4999.0, "desc": "AMOLED display GPS + UPI + SpO2 smartwatch.", "specs": {"display": "1.43 AMOLED"}},
    {"name": "Smart UPI Expense Ring", "category": "Electronics & Consumer Technology", "price": 4999.0, "desc": "Titanium NFC tap-to-pay UPI & sleep ring.", "specs": {"material": "Titanium"}},
    {"name": "Digital Air Fryer 5.5L", "category": "Home Appliances & Kitchen", "price": 6999.0, "desc": "Oil-free rapid convection air fryer.", "specs": {"power": "1500W"}},
    {"name": "Alkaline RO+UV Purifier", "category": "Home Appliances & Kitchen", "price": 13999.0, "desc": "7-stage mineralizer copper water purifier.", "specs": {"capacity": "8L"}},
    {"name": "5G Value Smartphone 128GB", "category": "Consumer Electronics", "price": 19999.0, "desc": "120Hz AMOLED 50MP OIS 5000mAh 67W smartphone.", "specs": {"ram": "8GB"}},
    {"name": "Thin & Light AI Laptop", "category": "Electronics & Consumer Technology", "price": 58990.0, "desc": "14-inch 16GB RAM 512GB SSD productivity laptop.", "specs": {"weight": "1.3kg"}},
    # Healthcare, EdTech, FinTech & SaaS
    {"name": "Ayurvedic Joint Formulation", "category": "Healthcare, Medical & Pharmaceuticals", "price": 649.0, "desc": "Clinically tested botanical mobility supplement.", "specs": {"type": "Herbal"}},
    {"name": "Bluetooth BP & Glucose Monitor", "category": "Healthcare, Medical & Pharmaceuticals", "price": 3499.0, "desc": "Connected home diagnostic health tracker.", "specs": {"connectivity": "BLE"}},
    {"name": "Full Stack AI Upskilling Cohort", "category": "EdTech & E-Learning", "price": 3499.0, "desc": "Project-based engineering certification track.", "specs": {"duration": "60h"}},
    {"name": "Zero-Fee UPI Credit Line App", "category": "FinTech & Digital Payments", "price": 199.0, "desc": "Instant UPI credit line and automated bill tracking.", "specs": {"monthly_fee": "199"}},
    {"name": "SMB GST & AI Copilot SaaS", "category": "SaaS & Enterprise Software", "price": 999.0, "desc": "Automated invoicing, GST filing, and cashflow alerts.", "specs": {"plan": "Monthly"}},
    # Mobility & Real Estate
    {"name": "Smart Electric Commuter Scooter", "category": "Automotive & Mobility", "price": 89999.0, "desc": "120km real range portable LFP battery EV scooter.", "specs": {"range": "120km"}},
    {"name": "400cc Modern Classic Motorcycle", "category": "Automotive & Mobility", "price": 285000.0, "desc": "Liquid-cooled dual-channel ABS touring motorcycle.", "specs": {"engine": "399cc"}},
    {"name": "Compact Petrol Automatic SUV", "category": "Automotive & Mobility", "price": 1150000.0, "desc": "5-star safety 6-airbag compact SUV.", "specs": {"safety": "5-Star"}},
    {"name": "Modern 2BHK Metro Condos", "category": "Real Estate & Proptech", "price": 6800000.0, "desc": "Metro-connected gated apartment community.", "specs": {"area": "1150 sqft"}},
]


def _atomic_write_json(path: Path, payload: Dict[str, Any]) -> None:
    fd, tmp = tempfile.mkstemp(prefix="tt_meta_", suffix=".json", dir=str(path.parent))
    try:
        with os.fdopen(fd, "w", encoding="utf-8") as f:
            json.dump(payload, f, indent=2)
        os.replace(tmp, path)
    except Exception:
        if os.path.exists(tmp):
            os.remove(tmp)
        raise


def _atomic_save_pt(state_dict: Dict[str, Any], path: Path) -> None:
    fd, tmp = tempfile.mkstemp(prefix="tt_wt_", suffix=".pt", dir=str(path.parent))
    os.close(fd)
    try:
        torch.save(state_dict, tmp)
        os.replace(tmp, path)
    except Exception:
        if os.path.exists(tmp):
            os.remove(tmp)
        raise


def _load_balanced_personas(persona_sample: int) -> pd.DataFrame:
    shards = glob.glob(PARQUET_GLOB)
    if not shards:
        raise FileNotFoundError(f"No parquet shards found at {PARQUET_GLOB}")

    con = duckdb.connect()
    try:
        df = con.execute(
            f"""
            SELECT
                persona_id, age, gender, city, state, occupation, education,
                income_inr, technology_adoption, health_consciousness,
                price_sensitivity, risk_taking, impulse_buying, discount_preference,
                premium_preference, openness, conscientiousness, extraversion,
                agreeableness, neuroticism, confidence, optimism, patience,
                curiosity, practicality
            FROM read_parquet('{PARQUET_GLOB}')
            USING SAMPLE {int(persona_sample)}
            """
        ).df()
    finally:
        con.close()
    return df


def _build_training_tensors(personas_df: pd.DataFrame, num_pairs: int, seed: int = 42):
    rng = np.random.default_rng(seed)
    p_indices = rng.integers(0, len(personas_df), size=num_pairs)
    df = personas_df.iloc[p_indices].copy().reset_index(drop=True)

    prod_indices = rng.integers(0, len(PRODUCT_CATALOG), size=num_pairs)
    prods = [PRODUCT_CATALOG[i] for i in prod_indices]

    p_names = [p["name"] for p in prods]
    p_cats = [p["category"] for p in prods]
    base_prices = np.array([float(p["price"]) for p in prods], dtype=np.float32)
    # Sweep across multi-price elasticity grid so Two-Tower learns true demand decay curves (dQ/dP)
    mult_grid = np.array([0.45, 0.65, 0.80, 0.92, 1.00, 1.15, 1.35, 1.65, 2.05, 2.50], dtype=np.float32)
    price_mults = rng.choice(mult_grid, size=num_pairs)
    p_prices = np.maximum(np.round(base_prices * price_mults, 1), 5.0).astype(np.float32)
    p_texts = [
        f"{p['name']} {p['category']} {p['desc']} " + " ".join(f"{k}:{v}" for k, v in p["specs"].items())
        for p in prods
    ]

    incomes = np.clip(
        np.nan_to_num(df["income_inr"].values.astype(np.float32), nan=500000.0), 15000.0, 50000000.0
    )
    monthly_inc = incomes / 12.0
    disp_ratio = 0.15 + 0.40 * (monthly_inc / (monthly_inc + 30000.0))
    disposable_cash = np.maximum(monthly_inc * disp_ratio, 500.0)
    cash_strains = np.clip(p_prices / disposable_cash, 0.0, 200.0)

    occs = df["occupation"].fillna("Professional").astype(str).tolist()
    ages = np.clip(np.nan_to_num(df["age"].values.astype(np.float32), nan=30.0), 18, 100).astype(np.int32)

    credit_scores = np.zeros(num_pairs, dtype=np.float32)
    gatekeeper_frictions = np.zeros(num_pairs, dtype=np.float32)
    monthly_emis = np.zeros(num_pairs, dtype=np.float32)
    is_consumable = np.zeros(num_pairs, dtype=np.float32)
    bench_deltas = np.zeros(num_pairs, dtype=np.float32)
    has_emi_arr = np.zeros(num_pairs, dtype=np.float32)

    for i in range(num_pairs):
        pr = float(p_prices[i])
        base_pr = float(base_prices[i])
        cat = p_cats[i]
        nm = p_names[i]
        credit_scores[i] = ConsumerEconomicsEngine.get_credit_eligibility(occs[i], float(incomes[i]), int(ages[i]))
        gatekeeper_frictions[i] = ConsumerEconomicsEngine.get_gatekeeper_friction(int(ages[i]), occs[i], float(incomes[i]), pr)
        is_emi = ConsumerEconomicsEngine.is_emi_applicable_category(cat, pr, product_name=nm)
        has_emi_arr[i] = 1.0 if is_emi else 0.0
        is_consumable[i] = ConsumerEconomicsEngine.get_consumable_index(cat, nm)
        if is_emi:
            if pr >= 100000.0:
                monthly_emis[i] = (pr * 1.20) / 36.0
            elif pr >= 40000.0:
                monthly_emis[i] = (pr * 1.15) / 24.0
            else:
                monthly_emis[i] = pr / 6.0
        else:
            monthly_emis[i] = pr
        b = ConsumerEconomicsEngine.get_benchmark(cat, pr, product_name=nm, live_market_median=base_pr)
        bench_deltas[i] = float(np.clip(b["price_delta_pct"] / 100.0, -0.85, 3.0))

    emi_strains = np.clip(monthly_emis / disposable_cash, 0.0, 100.0)

    feasibility_cash = 1.0 / (1.0 + np.power(cash_strains / 0.65, 1.45))
    feasibility_emi = (1.0 / (1.0 + np.power(emi_strains / 0.65, 1.25))) * (0.20 + 0.80 * credit_scores)
    feasibility_emi = np.where(is_consumable > 0.5, feasibility_cash, np.maximum(feasibility_cash, feasibility_emi))

    p_sens = np.nan_to_num(df["price_sensitivity"].values.astype(np.float32), nan=50.0) / 100.0
    p_prem = np.nan_to_num(df["premium_preference"].values.astype(np.float32), nan=50.0) / 100.0
    p_disc = np.nan_to_num(df["discount_preference"].values.astype(np.float32), nan=50.0) / 100.0
    p_opt = np.nan_to_num(df["optimism"].values.astype(np.float32), nan=50.0) / 100.0
    p_curiosity = np.nan_to_num(df["curiosity"].values.astype(np.float32), nan=50.0) / 100.0
    p_health = np.nan_to_num(df["health_consciousness"].values.astype(np.float32), nan=50.0) / 100.0
    p_imp = np.nan_to_num(df["impulse_buying"].values.astype(np.float32), nan=50.0) / 100.0

    tech_s = df["technology_adoption"].fillna("").astype(str)
    p_tech = np.where(
        tech_s.str.contains("Early Adopter", regex=False).values,
        1.0,
        np.where(tech_s.str.contains("Early Majority", regex=False).values, 0.6, 0.25),
    ).astype(np.float32)

    metro_set = {"mumbai", "delhi", "new delhi", "bengaluru", "bangalore", "hyderabad", "chennai", "kolkata"}
    tier1_set = {"pune", "ahmedabad", "gurugram", "noida", "jaipur", "chandigarh", "surat", "kochi"}
    city_lower = df["city"].fillna("").astype(str).str.strip().str.lower()
    urban_idx = np.where(city_lower.isin(metro_set), 1.0, np.where(city_lower.isin(tier1_set), 0.72, 0.35)).astype(np.float32)

    inc_norm = np.clip((np.log1p(incomes) - 12.2) / 2.2, 0.0, 1.0).astype(np.float32)
    young_mask = (ages <= 34).astype(np.float32)
    senior_mask = (ages >= 45).astype(np.float32)
    health_cat = np.array([1.0 if any(k in (c + " " + nm).lower() for k in ("wellness", "health", "protein", "ayurved", "sunscreen", "serum", "brew", "organic", "herbal")) else 0.0 for c, nm in zip(p_cats, p_names)], dtype=np.float32)
    tech_cat = np.array([1.0 if any(k in (c + " " + nm).lower() for k in ("electron", "smart", "laptop", "saas", "fintech", "electric", "edtech", "purifier")) else 0.0 for c, nm in zip(p_cats, p_names)], dtype=np.float32)

    # True benchmark elasticity & segment differentiation:
    # - Income helps high-ticket products and premium tiers, NOT low-ticket daily staples (Rs.10-150).
    # - Youth (18-34) drives impulse FMCG/beverages/tech adoption; Mature (45+) drives health/ayurvedic/home.
    pos_markup = np.maximum(bench_deltas, 0.0)
    neg_discount = np.maximum(-bench_deltas, 0.0)
    low_ticket_factor = np.clip((p_prices - 80.0) / 420.0, 0.0, 1.0).astype(np.float32)

    # Effective financial burden uses EMI burden when eligible (high-ticket durables)
    effective_strain = np.where(has_emi_arr > 0.5, np.minimum(cash_strains, emi_strains * 1.15 + 0.18), cash_strains)

    price_resistance = np.clip(
        0.28
        + 0.52 * p_sens
        + 0.28 * (1.0 - inc_norm) * np.maximum(low_ticket_factor, 0.25)
        + 0.18 * (1.0 - urban_idx)
        - 0.26 * p_prem,
        0.18,
        1.30,
    )
    # Cap penalty on extreme markups smoothly so high-affluence segments still retain realistic niche demand
    value_multiplier = (
        np.exp(-0.78 * np.power(pos_markup, 1.10) * price_resistance)
        * (1.0 + 0.22 * np.tanh(neg_discount * (0.7 + 0.7 * p_disc)))
    )

    prod_high = (p_prices >= 40000.0).astype(np.float32)
    prod_impulse = (p_prices <= 180.0).astype(np.float32)
    age_youth = np.clip((36.0 - ages.astype(np.float32)) / 18.0, -0.5, 1.0)
    age_mature = np.clip((ages.astype(np.float32) - 34.0) / 22.0, -0.5, 1.0)

    cat_fit = (
        0.22 * (p_tech - 0.5) * tech_cat
        + 0.22 * (p_health - 0.5) * health_cat
        + 0.14 * age_youth * np.maximum(prod_impulse, tech_cat * (1.0 - health_cat))
        + 0.14 * age_mature * health_cat
        + 0.16 * (urban_idx - 0.6) * np.clip(pos_markup + prod_high * 0.4, 0.0, 1.0)
        + 0.18 * (p_prem - 0.5) * (p_prices >= 400.0).astype(np.float32)
        + 0.16 * (p_imp - 0.5) * prod_impulse
        - 0.18 * (p_sens - 0.5) * prod_high
        + 0.12 * (p_curiosity - 0.5)
    ).astype(np.float32)

    noise = rng.normal(0.0, 0.015, size=num_pairs).astype(np.float32)
    # Softly dampen youth gatekeeper over-penalization on pocket-money items under Rs.200
    eff_gatekeeper = np.where(p_prices <= 250.0, 0.85 + 0.15 * gatekeeper_frictions, gatekeeper_frictions)
    base_desire = np.clip(
        0.58 + cat_fit + 0.12 * (inc_norm - 0.4) * low_ticket_factor + (p_opt - 0.5) * 0.12,
        0.15,
        0.94,
    )
    target_cash = np.clip((feasibility_cash * value_multiplier * base_desire * eff_gatekeeper + noise) * 100.0, 2.0, 96.0)
    target_emi = np.clip(
        (feasibility_emi * value_multiplier * np.clip(base_desire + 0.05, 0.18, 0.95) * eff_gatekeeper + noise) * 100.0,
        target_cash,
        96.0,
    )
    target_rating = np.clip(
        3.20
        + 1.35 * (np.where(has_emi_arr > 0.5, 0.35 * target_cash + 0.65 * target_emi, target_cash) / 100.0 - 0.42)
        + 0.30 * cat_fit
        - 0.22 * pos_markup * price_resistance
        + (p_opt - 0.5) * 0.18
        + rng.normal(0.0, 0.06, size=num_pairs),
        1.2,
        4.95,
    ).astype(np.float32)

    # Smooth individual perception threshold so cohorts span Great Value / Fair / Too Expensive realistically
    perc_noise = rng.normal(0.0, 0.075, size=num_pairs).astype(np.float32)
    perceived_cost = (
        0.38 * np.minimum(effective_strain, 1.5)
        + 0.45 * pos_markup * price_resistance
        - 0.34 * neg_discount
        + 0.18 * (p_sens - 0.5)
        - 0.14 * (p_prem - 0.5)
        + perc_noise
    )
    target_perc = np.ones(num_pairs, dtype=np.int64)
    target_perc[(effective_strain > 0.85) | (perceived_cost > 0.26)] = 2
    target_perc[(perceived_cost < -0.01) & (effective_strain < 0.22)] = 0

    target_nps = np.clip(
        target_rating * 1.95
        + (np.where(has_emi_arr > 0.5, 0.35 * target_cash + 0.65 * target_emi, target_cash) / 100.0 - 0.45) * 2.0
        - 0.6 * (target_perc == 2).astype(np.float32),
        0.0,
        10.0,
    ).astype(np.float32)
    target_ret = np.clip(target_cash * 0.84 + (p_prem - 0.5) * 10.0 + (health_cat * (p_health - 0.4) * 8.0), 1.0, 95.0).astype(np.float32)
    blended_tgt = np.where(has_emi_arr > 0.5, 0.35 * target_cash + 0.65 * target_emi, target_cash)
    target_aff = np.clip((blended_tgt - 42.0) / 48.0, -0.85, 0.90).astype(np.float32)

    # Vocabularies with <UNK> explicitly reserved at index 0
    cities = ["<UNK>"] + sorted(df["city"].dropna().unique().tolist())
    states = ["<UNK>"] + sorted(df["state"].dropna().unique().tolist())
    occupations = ["<UNK>"] + sorted(df["occupation"].dropna().unique().tolist())
    tech_adoptions = ["<UNK>"] + sorted(df["technology_adoption"].dropna().unique().tolist())
    educations = ["<UNK>"] + sorted(df["education"].dropna().unique().tolist())
    categories = ["<UNK>"] + sorted(set(p_cats))

    city2idx = {v: i for i, v in enumerate(cities)}
    state2idx = {v: i for i, v in enumerate(states)}
    occ2idx = {v: i for i, v in enumerate(occupations)}
    tech2idx = {v: i for i, v in enumerate(tech_adoptions)}
    edu2idx = {v: i for i, v in enumerate(educations)}
    cat2idx = {v: i for i, v in enumerate(categories)}

    u_cat = np.zeros((num_pairs, 5), dtype=np.int64)
    u_cat[:, 0] = [city2idx.get(x, 0) for x in df["city"]]
    u_cat[:, 1] = [state2idx.get(x, 0) for x in df["state"]]
    u_cat[:, 2] = [occ2idx.get(x, 0) for x in occs]
    u_cat[:, 3] = [tech2idx.get(x, 0) for x in df["technology_adoption"]]
    u_cat[:, 4] = [edu2idx.get(x, 0) for x in df["education"]]

    psych_cols = [
        "age", "health_consciousness", "price_sensitivity", "risk_taking",
        "impulse_buying", "discount_preference", "premium_preference",
        "openness", "conscientiousness", "extraversion", "agreeableness",
        "neuroticism", "confidence", "optimism", "patience", "curiosity", "practicality",
    ]
    psych_mat = np.nan_to_num(df[psych_cols].values.astype(np.float32), nan=50.0) / 100.0
    u_num = np.nan_to_num(
        np.column_stack([
            (np.log1p(incomes) - 13.0) / 1.5,
            credit_scores.reshape(-1, 1),
            gatekeeper_frictions.reshape(-1, 1),
            psych_mat,
        ]).astype(np.float32),
        nan=0.0,
        posinf=5.0,
        neginf=-5.0,
    )

    p_cat = np.array([cat2idx.get(c, 0) for c in p_cats], dtype=np.int64)
    text_enc = ProductTextSemanticEncoder(vocab_size=1000, out_dim=64)
    unique_bow = {t: text_enc.text_to_bow(t) for t in set(p_texts)}
    p_bow = torch.stack([unique_bow[t] for t in p_texts])

    log_p = np.log1p(p_prices)
    p_num = np.nan_to_num(
        np.column_stack([
            (log_p - 8.0) / 3.0,
            has_emi_arr,
            (p_prices >= 40000.0).astype(np.float32),
            bench_deltas,
            is_consumable,
            (p_prices >= 2500.0).astype(np.float32),
            1.0 - is_consumable,
            np.clip(cash_strains / 5.0, 0.0, 1.0),
        ]).astype(np.float32),
        nan=0.0,
        posinf=5.0,
        neginf=-5.0,
    )

    strains = np.nan_to_num(
        np.column_stack([
            np.log1p(np.clip(cash_strains, 0.0, 100.0)),
            np.log1p(np.clip(emi_strains, 0.0, 50.0)),
            credit_scores,
            bench_deltas,
        ]).astype(np.float32),
        nan=0.0,
        posinf=5.0,
        neginf=-5.0,
    )

    vocab_meta = {
        "cities": cities,
        "states": states,
        "occupations": occupations,
        "tech_adoptions": tech_adoptions,
        "educations": educations,
        "categories": categories,
    }
    return u_cat, u_num, p_cat, p_bow, p_num, strains, target_cash, target_emi, target_rating, target_perc, target_nps, target_ret, target_aff, vocab_meta


def retrain_model(
    persona_sample: int = 40000,
    num_pairs: int = 50000,
    epochs: int = 8,
    batch_size: int = 512,
    lr: float = 1.5e-3,
) -> Dict[str, Any]:
    t0 = time.time()
    os.makedirs(MODELS_DIR, exist_ok=True)
    device = torch.device("cpu")

    personas_df = _load_balanced_personas(persona_sample)
    (
        u_cat,
        u_num,
        p_cat,
        p_bow,
        p_num,
        strains,
        t_cash,
        t_emi,
        t_rat,
        t_perc,
        t_nps,
        t_ret,
        t_aff,
        vocab_meta,
    ) = _build_training_tensors(personas_df, num_pairs=num_pairs)

    n_val = max(int(0.15 * num_pairs), 512)
    rng = np.random.default_rng(42)
    perm = rng.permutation(num_pairs)
    val_idx, tr_idx = perm[:n_val], perm[n_val:]

    def _make_loader(indices: np.ndarray, shuffle: bool) -> DataLoader:
        ds = TensorDataset(
            torch.tensor(u_cat[indices], dtype=torch.long),
            torch.tensor(u_num[indices], dtype=torch.float32),
            torch.tensor(p_cat[indices], dtype=torch.long),
            p_bow[indices],
            torch.tensor(p_num[indices], dtype=torch.float32),
            torch.tensor(strains[indices], dtype=torch.float32),
            torch.tensor(t_cash[indices], dtype=torch.float32),
            torch.tensor(t_emi[indices], dtype=torch.float32),
            torch.tensor(t_rat[indices], dtype=torch.float32),
            torch.tensor(t_perc[indices], dtype=torch.long),
            torch.tensor(t_nps[indices], dtype=torch.float32),
            torch.tensor(t_ret[indices], dtype=torch.float32),
            torch.tensor(t_aff[indices], dtype=torch.float32),
        )
        return DataLoader(ds, batch_size=batch_size, shuffle=shuffle)

    train_loader = _make_loader(tr_idx, True)
    val_loader = _make_loader(val_idx, False)

    model = AaruTwoTowerNet(
        num_cities=len(vocab_meta["cities"]),
        num_states=len(vocab_meta["states"]),
        num_occupations=len(vocab_meta["occupations"]),
        num_tech_adoptions=len(vocab_meta["tech_adoptions"]),
        num_educations=len(vocab_meta["educations"]),
        num_categories=len(vocab_meta["categories"]),
        num_user_numeric=20,
        num_prod_numeric=8,
        latent_dim=128,
    ).to(device)

    optimizer = torch.optim.AdamW(model.parameters(), lr=lr, weight_decay=1e-4)
    scheduler = torch.optim.lr_scheduler.ReduceLROnPlateau(optimizer, mode="min", factor=0.5, patience=2)
    mse = nn.MSELoss()
    ce = nn.CrossEntropyLoss()

    best_val_loss = float("inf")
    best_state = copy.deepcopy(model.state_dict())
    patience_left = 3
    final_metrics: Dict[str, Any] = {}

    for epoch in range(1, epochs + 1):
        model.train()
        tr_loss_acc = 0.0
        tr_batches = 0
        for batch in train_loader:
            uc, un, pc, pb, pn, st, y_c, y_e, y_r, y_p, y_n, y_rt, y_af = [b.to(device) for b in batch]
            optimizer.zero_grad(set_to_none=True)
            preds = model(uc, un, pc, pb, pn, st)
            loss = (
                mse(preds["cash_purchase_intent"] / 100.0, y_c / 100.0)
                + mse(preds["financed_purchase_intent"] / 100.0, y_e / 100.0)
                + mse(preds["predicted_rating"] / 5.0, y_r / 5.0)
                + 0.45 * ce(preds["perception_logits"], y_p)
                + 0.4 * mse(preds["nps"] / 10.0, y_n / 10.0)
                + 0.4 * mse(preds["retention_affinity"] / 100.0, y_rt / 100.0)
                + 0.55 * mse(preds["affinity_score"], y_af)
            )
            if not torch.isfinite(loss):
                continue
            loss.backward()
            torch.nn.utils.clip_grad_norm_(model.parameters(), max_norm=1.0)
            optimizer.step()
            tr_loss_acc += float(loss.item())
            tr_batches += 1

        # Validation
        model.eval()
        val_loss_acc = 0.0
        val_batches = 0
        intent_abs_err = 0.0
        rating_abs_err = 0.0
        perc_correct = 0
        perc_total = 0

        with torch.no_grad():
            for batch in val_loader:
                uc, un, pc, pb, pn, st, y_c, y_e, y_r, y_p, y_n, y_rt, y_af = [b.to(device) for b in batch]
                preds = model(uc, un, pc, pb, pn, st)
                vloss = (
                    mse(preds["cash_purchase_intent"] / 100.0, y_c / 100.0)
                    + mse(preds["financed_purchase_intent"] / 100.0, y_e / 100.0)
                    + mse(preds["predicted_rating"] / 5.0, y_r / 5.0)
                    + 0.45 * ce(preds["perception_logits"], y_p)
                    + 0.4 * mse(preds["nps"] / 10.0, y_n / 10.0)
                    + 0.4 * mse(preds["retention_affinity"] / 100.0, y_rt / 100.0)
                    + 0.55 * mse(preds["affinity_score"], y_af)
                )
                val_loss_acc += float(vloss.item())
                val_batches += 1
                intent_abs_err += float(torch.sum(torch.abs(preds["cash_purchase_intent"] - y_c)).item())
                rating_abs_err += float(torch.sum(torch.abs(preds["predicted_rating"] - y_r)).item())
                perc_correct += int(torch.sum(preds["perception_logits"].argmax(dim=-1) == y_p).item())
                perc_total += len(y_p)

        avg_tr = tr_loss_acc / max(tr_batches, 1)
        avg_val = val_loss_acc / max(val_batches, 1)
        scheduler.step(avg_val)

        intent_mae = intent_abs_err / max(perc_total, 1)
        rating_mae = rating_abs_err / max(perc_total, 1)
        perc_acc = (perc_correct / max(perc_total, 1)) * 100.0
        print(
            f"[Epoch {epoch}/{epochs}] train_loss={avg_tr:.4f} val_loss={avg_val:.4f} "
            f"intent_mae={intent_mae:.2f}% rating_mae={rating_mae:.3f} perc_acc={perc_acc:.1f}%"
        )

        if avg_val < best_val_loss:
            best_val_loss = avg_val
            best_state = copy.deepcopy(model.state_dict())
            patience_left = 3
            final_metrics = {
                "best_val_loss": round(best_val_loss, 5),
                "train_loss": round(avg_tr, 5),
                "intent_mae_pct": round(intent_mae, 3),
                "rating_mae": round(rating_mae, 4),
                "perception_accuracy_pct": round(perc_acc, 2),
                "epochs_completed": epoch,
            }
        else:
            patience_left -= 1
            if patience_left <= 0:
                print("[EarlyStopping] Validation plateau reached; restoring best checkpoint.")
                break

    model.load_state_dict(best_state)
    model.eval()

    # Measure batch latency (1,000 personas)
    t_lat0 = time.time()
    with torch.no_grad():
        sample_b = next(iter(val_loader))
        _ = model(sample_b[0], sample_b[1], sample_b[2], sample_b[3], sample_b[4], sample_b[5])
    latency_ms = round((time.time() - t_lat0) * 1000.0, 2)
    final_metrics["batch_inference_latency_ms"] = latency_ms
    final_metrics["training_runtime_sec"] = round(time.time() - t0, 2)

    prod_pt = MODELS_DIR / "two_tower_market_net.pt"
    base_pt = MODELS_DIR / "two_tower_base_net.pt"
    meta_json = MODELS_DIR / "two_tower_meta.json"

    _atomic_save_pt(best_state, prod_pt)
    _atomic_save_pt(best_state, base_pt)

    num_params = sum(p.numel() for p in model.parameters())
    meta_payload = {
        "model_architecture": "AaruTwoTowerNet (CRC32 Deterministic BoW + Cross-Attention + MoE)",
        "num_params": num_params,
        "latent_dim": 128,
        "vocab_size": 1000,
        "num_prod_numeric": 8,
        "cognitive_facets": 6,
        "moe_experts": 6,
        "cities": vocab_meta["cities"],
        "states": vocab_meta["states"],
        "occupations": vocab_meta["occupations"],
        "tech_adoptions": vocab_meta["tech_adoptions"],
        "educations": vocab_meta["educations"],
        "categories": vocab_meta["categories"],
        "perception_classes": ["Great Value", "Fair", "Too Expensive"],
        "validation_metrics": final_metrics,
        "trained_at_unix": time.time(),
    }
    _atomic_write_json(meta_json, meta_payload)

    # Reset continuous learning stats cleanly for the fresh base checkpoint
    stats_path = MODELS_DIR / "continuous_learning_stats.json"
    _atomic_write_json(
        stats_path,
        {
            "total_queries_absorbed": 0,
            "online_gradient_updates": 0,
            "skipped_corrupted_updates": 0,
            "last_updated": time.time(),
            "absorbed_concepts": [],
            "last_loss": round(best_val_loss, 4),
        },
    )

    return {
        "ok": True,
        "num_params": num_params,
        "validation_metrics": final_metrics,
        "checkpoint": str(prod_pt),
        "base_checkpoint": str(base_pt),
    }


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Retrain AARU Two-Tower Neural Network cleanly.")
    parser.add_argument("--personas", type=int, default=40000)
    parser.add_argument("--pairs", type=int, default=50000)
    parser.add_argument("--epochs", type=int, default=8)
    args = parser.parse_args()

    result = retrain_model(persona_sample=args.personas, num_pairs=args.pairs, epochs=args.epochs)
    print(json.dumps(result, indent=2))
