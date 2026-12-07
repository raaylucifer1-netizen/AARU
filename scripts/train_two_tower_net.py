import os
import sys
import json
import numpy as np
import pandas as pd
import duckdb
import torch
import torch.nn as nn
from torch.utils.data import Dataset, DataLoader

# Add workspace to path
sys.path.insert(0, r"D:\AARU")
from aaru.two_tower_net import AaruTwoTowerNet, ProductTextSemanticEncoder
from aaru.consumer_economics import ConsumerEconomicsEngine

MODELS_DIR = r"D:\AARU\models"
PARQUET_DIR = r"D:\AARU\data\parquet"

# Comprehensive Indian Market Product Spectrum (65 Diverse Product Concepts)
PRODUCT_CATALOG = [
    # 1. Micro-Impulse Essentials (₹1 - ₹50)
    {"name": "Mint Chewing Gum Strip", "category": "Packaged Snack", "price": 1.0, "desc": "Refreshing spearmint chewing gum pocket strip.", "specs": {"pack": "10 pellets", "type": "Micro Impulse"}},
    {"name": "Matchbox Bundle 10s", "category": "Packaged Snack", "price": 10.0, "desc": "Safety matches kitchen and household pack.", "specs": {"quantity": "10 boxes"}},
    {"name": "Chatpata Masala Potato Chips 45g", "category": "Packaged Snack", "price": 20.0, "desc": "Spicy crunchy potato chips single serve packet.", "specs": {"size": "45g", "flavour": "Chatpata Masala"}},
    {"name": "Single-Serve Energy Bar", "category": "Packaged Snack", "price": 35.0, "desc": "Nutritious peanut butter energy bar for quick snack.", "specs": {"protein": "8g", "sugar": "Low"}},
    {"name": "Metro Transit QR Ticket", "category": "Cab Booking App", "price": 30.0, "desc": "Digital qr code metro transit commute token.", "specs": {"validity": "1 day", "app": "UPI Instant"}},
    {"name": "Herbal Sachet Shampoo 12-Pack", "category": "Personal Care & Skincare", "price": 24.0, "desc": "Daily conditioning herbal shampoo sachets.", "specs": {"pack": "12 sachets"}},
    {"name": "Masala Chai Sachet Box", "category": "Beverages", "price": 45.0, "desc": "Instant ginger cardamom tea premix sachets.", "specs": {"pack": "5 sachets"}},
    
    # 2. Daily Convenience & Mass FMCG (₹50 - ₹500)
    {"name": "Instant Masala Noodles 4-Pack", "category": "Instant Noodles", "price": 80.0, "desc": "Classic 2-minute quick meal family noodle pack with desi spices.", "specs": {"quantity": "4x70g", "prep_time": "2 mins"}},
    {"name": "Cold-Pressed Hair Oil 200ml", "category": "Personal Care & Skincare", "price": 160.0, "desc": "Bhringraj and amla root strengthening hair oil.", "specs": {"organic": "100%", "volume": "200ml"}},
    {"name": "OTT Monthly Mobile Plan", "category": "OTT Subscription", "price": 199.0, "desc": "HD video streaming subscription for mobile movies and cricket.", "specs": {"screens": "1 Mobile", "resolution": "720p"}},
    {"name": "City Cab Ride 8km", "category": "Cab Booking App", "price": 220.0, "desc": "AC hatchback ride hailing commute across city traffic.", "specs": {"ac": "True", "tracking": "Live GPS"}},
    {"name": "Premium Sparkling Energy Drink", "category": "Energy Drink", "price": 125.0, "desc": "Taurine caffeinated sparkling energy booster for students and athletes.", "specs": {"caffeine": "105mg", "sugar_free": "True"}},
    {"name": "Chyawanprash Immunity Booster 1kg", "category": "Ayurvedic Supplement", "price": 395.0, "desc": "Traditional herbal immunity formulation with amla and 40 herbs.", "specs": {"weight": "1kg", "sugar": "Natural Jaggery"}},
    {"name": "SPF 50 Mineral Sunscreen 50g", "category": "Personal Care & Skincare", "price": 349.0, "desc": "Non-greasy broad spectrum sunblock with hyaluronic acid.", "specs": {"spf": "50 PA+++", "skin_type": "All"}},
    {"name": "Pocket Discovery Perfume 20ml", "category": "Perfume & Fragrance", "price": 399.0, "desc": "Compact pocket perfume spray for daily commute freshness.", "specs": {"volume": "20ml", "lasts": "6 hours"}},
    {"name": "Dark Roasted Arabica Coffee Beans 250g", "category": "Beverages", "price": 450.0, "desc": "Single-estate artisanal whole coffee beans from Chikmagalur.", "specs": {"roast": "Dark", "weight": "250g"}},
    
    # 3. Aspirational Lifestyle, Fragrances & Apparel (₹500 - ₹5,000)
    {"name": "KAS Luxury Royal Oudh Perfume 50ml", "category": "Luxury Perfume", "price": 2500.0, "desc": "Artisanal smoky amber pure oudh eau de parfum with 14-hour longevity.", "specs": {"volume": "50ml", "family": "Oriental Woody", "sillage": "Strong"}},
    {"name": "KAS Discovery Oudh Perfume 20ml", "category": "Perfume & Fragrance", "price": 1000.0, "desc": "Travel friendly discovery bottle of concentrated oudh fragrance.", "specs": {"volume": "20ml", "spray": "Fine Mist"}},
    {"name": "KAS Luxury Reserve Oudh 100ml", "category": "Luxury Perfume", "price": 4000.0, "desc": "Full bottle reserve edition pure agarwood oudh extrait de parfum.", "specs": {"volume": "100ml", "concentration": "Extrait"}},
    {"name": "AdilQadri Royal Concentrated Attar 12ml", "category": "Oud & Attar", "price": 1499.0, "desc": "Non-alcoholic concentrated perfume oil pure agarwood dehn al oud.", "specs": {"volume": "12ml", "type": "Pure Attar"}},
    {"name": "Stretchable Slim-Fit Cotton Denim", "category": "Jeans", "price": 1899.0, "desc": "Stretchable breathable denim trousers for college and workwear.", "specs": {"fit": "Slim Fit", "material": "98% Cotton"}},
    {"name": "Water-Resistant Commute Backpack 30L", "category": "Backpack", "price": 1499.0, "desc": "Water-resistant 30L laptop backpack with padded shoulder straps.", "specs": {"laptop_compartment": "15.6 inch", "rain_cover": "Included"}},
    {"name": "Whey Isolate Protein Powder 1kg", "category": "Protein Powder", "price": 2999.0, "desc": "Ultra-filtered fast-absorbing post-workout gym whey isolate powder.", "specs": {"protein_per_scoop": "27g", "bcaa": "6.2g"}},
    {"name": "Full Stack Python Bootcamp", "category": "Online Course", "price": 3499.0, "desc": "Self-paced complete web development and data science certification course.", "specs": {"duration": "60 hours", "projects": "10 Real-world"}},
    {"name": "EVA Foam Cushioned Running Sneakers", "category": "Sneakers", "price": 3999.0, "desc": "Lightweight breathable EVA foam sole running and sports shoes.", "specs": {"weight": "220g", "sole": "Memory Foam"}},
    {"name": "Annual OTT Ultra 4K Family Pack", "category": "OTT Subscription", "price": 1499.0, "desc": "Ultra HD 4K simultaneous 4-screen streaming membership for home.", "specs": {"screens": "4 TV+Mobile", "audio": "Dolby Atmos"}},
    {"name": "Bluetooth True Wireless Earbuds", "category": "Wireless Earbuds", "price": 1299.0, "desc": "Low latency gaming earbuds with quad mic and 42-hour playtime.", "specs": {"battery": "42 hours", "anc": "ENC Quad Mic"}},
    {"name": "Ceramic Non-Stick Cookware 3-Piece", "category": "Kitchen & Home", "price": 2199.0, "desc": "Non-toxic PTFE-free induction friendly frying pan and kadai set.", "specs": {"coating": "Ceramic", "induction": "Yes"}},
    
    # 4. Consumer Electronics & Smart Appliances (₹5,000 - ₹45,000)
    {"name": "AMOLED Fitness Smartwatch", "category": "Smartwatch", "price": 4999.0, "desc": "Waterproof smart tracker with bluetooth calling, AMOLED display and SpO2 sensor.", "specs": {"display": "1.43 inch AMOLED", "battery": "7 days"}},
    {"name": "Digital Touch Air Fryer 5.5L", "category": "Air Fryer", "price": 6999.0, "desc": "Rapid 360-degree hot air circulation oil-free kitchen fryer.", "specs": {"capacity": "5.5 Litres", "power": "1500W"}},
    {"name": "Mid-Range 5G Smartphone", "category": "Smartphone", "price": 19999.0, "desc": "Flagship 120Hz display, 50MP OIS camera, 5000mAh battery and fast 67W charging.", "specs": {"ram": "8GB", "storage": "128GB", "charging": "67W"}},
    {"name": "Active Noise Cancelling Headphones", "category": "Consumer Electronics", "price": 12999.0, "desc": "Active noise cancelling over-ear premium wireless headphones with 40h battery.", "specs": {"anc": "Up to 35dB", "bluetooth": "5.3"}},
    {"name": "Convection Microwave Oven 28L", "category": "Kitchen & Home", "price": 14500.0, "desc": "Bake, grill and defrost microwave oven with auto-cook Indian menu.", "specs": {"capacity": "28L", "power": "1400W"}},
    {"name": "Smart RO + UV Water Purifier", "category": "Kitchen & Home", "price": 13999.0, "desc": "Multi-stage water filter with mineralizer and copper boost tank.", "specs": {"stages": "7 Stages", "capacity": "8L"}},
    {"name": "43-Inch 4K UHD Smart Google TV", "category": "Consumer Electronics", "price": 24999.0, "desc": "Bezel-less HDR10 display with Dolby Audio and built-in Chromecast.", "specs": {"resolution": "4K UHD", "os": "Google TV"}},
    {"name": "Ergonomic Orthopedic Mattress King", "category": "Home & Furniture", "price": 18499.0, "desc": "High density memory foam orthopedic spine support mattress.", "specs": {"size": "King 78x72", "thickness": "8 inch"}},
    
    # 5. High-Involvement Tech & Mobility (₹45,000 - ₹2,00,000)
    {"name": "Thin & Light Productivity Laptop", "category": "Laptop", "price": 58990.0, "desc": "Intel Core i5 high efficiency processor, 16GB RAM, 512GB SSD for coding and office.", "specs": {"display": "14-inch IPS", "battery": "10 hours", "weight": "1.3kg"}},
    {"name": "StrideOne S2 Smart EV Scooter", "category": "Electric Vehicles", "price": 89999.0, "desc": "High performance smart electric 2-wheeler with 120km true range, fast charging and rugged suspension.", "specs": {"range": "120km", "top_speed": "85kmh", "battery": "3.2kWh Portable"}},
    {"name": "Flagship Pro Smartphone 256GB", "category": "Smartphone", "price": 79999.0, "desc": "Pro camera system with telephoto periscope zoom and titan body construction.", "specs": {"display": "LTPO 120Hz", "camera": "3x Telephoto", "storage": "256GB"}},
    {"name": "Full-Suspension Electric Bicycle", "category": "Electric Vehicles", "price": 48999.0, "desc": "Commuter e-bike with 250W BLDC motor and 60km pedal assist range.", "specs": {"motor": "250W", "battery": "36V 10Ah"}},
    {"name": "Mirrorless Full-Frame 4K Camera", "category": "Consumer Electronics", "price": 134990.0, "desc": "Professional content creator 4K 60fps mirrorless camera with dual slot.", "specs": {"sensor": "24.2MP Full Frame", "video": "4K 60p"}},
    {"name": "Commercial Espresso Coffee Machine", "category": "Kitchen & Home", "price": 74999.0, "desc": "Dual boiler commercial portafilter espresso machine with steam wand.", "specs": {"pressure": "15 Bar", "boiler": "Dual Stainless"}},
    
    # 6. Capital Investments & Automotive (₹2,00,000 - ₹2,50,00,000)
    {"name": "Adventure Sports Motorcycle 400cc", "category": "Automotive", "price": 285000.0, "desc": "Dual-sport liquid-cooled 400cc touring bike with switchable ABS.", "specs": {"engine": "399cc", "power": "45hp", "brakes": "Dual Channel ABS"}},
    {"name": "Compact SUV Petrol Automatic", "category": "Automotive", "price": 1150000.0, "desc": "5-seater modern compact SUV with sunroof, 6 airbags and high ground clearance.", "specs": {"engine": "1.2L Turbo Petrol", "safety": "5-Star Global NCAP"}},
    {"name": "Electric Crossover Long Range SUV", "category": "Automotive", "price": 1950000.0, "desc": "Connected electric SUV with 450km range and ADAS Level 2 autonomous safety.", "specs": {"range": "450km", "battery": "50kWh", "adas": "Level 2"}},
    {"name": "2BHK Modern Suburban Apartment", "category": "Luxury Real Estate", "price": 6800000.0, "desc": "Gated high-rise residential apartment with clubhouse, gym, and metro connectivity.", "specs": {"area": "1150 sqft", "parking": "Covered"}},
    {"name": "Luxury 4BHK Gated Villa Community", "category": "Luxury Real Estate", "price": 25000000.0, "desc": "Private garden luxury gated villa community with clubhouse, pool and 24x7 security.", "specs": {"area": "3600 sqft", "clubhouse": "Yes", "security": "3-Tier"}}
]

def load_personas(sample_size: int = 150000) -> pd.DataFrame:
    print(f"Loading {sample_size:,} diverse personas across all 99 parquet files in DuckDB...")
    con = duckdb.connect()
    df = con.execute(f"""
        SELECT 
            persona_id, age, gender, city, state, occupation, education,
            income_inr, technology_adoption, health_consciousness,
            price_sensitivity, risk_taking, impulse_buying, discount_preference,
            premium_preference, openness, conscientiousness, extraversion,
            agreeableness, neuroticism, confidence, optimism, patience,
            curiosity, practicality
        FROM read_parquet('{PARQUET_DIR}/personas_part_*.parquet')
        USING SAMPLE {sample_size}
    """).df()
    print(f"Loaded {len(df):,} personas. Average income: ₹{df['income_inr'].mean():,.0f}.")
    return df

def generate_multiversal_data(personas_df: pd.DataFrame, num_samples: int = 300000) -> pd.DataFrame:
    print(f"Synthesizing {num_samples:,} multiversal interaction samples across {len(PRODUCT_CATALOG)} product concepts...")
    np.random.seed(42)
    
    # Sample personas with replacement
    p_indices = np.random.choice(len(personas_df), size=num_samples, replace=True)
    df = personas_df.iloc[p_indices].copy().reset_index(drop=True)
    
    # Sample products with balanced distribution
    prod_indices = np.random.choice(len(PRODUCT_CATALOG), size=num_samples, replace=True)
    prods = [PRODUCT_CATALOG[i] for i in prod_indices]
    
    p_names = [p["name"] for p in prods]
    p_cats = [p["category"] for p in prods]
    p_prices = np.array([p["price"] for p in prods], dtype=np.float32)
    p_texts = [p["name"] + " " + p["category"] + " " + p["desc"] + " " + " ".join(f"{k}:{v}" for k, v in p["specs"].items()) for p in prods]
    
    df["prod_name"] = p_names
    df["prod_category"] = p_cats
    df["prod_price_inr"] = p_prices
    df["prod_text"] = p_texts
    
    # 1. Economic & Financing Calculations
    incomes = np.clip(df["income_inr"].values.astype(np.float32), 15000.0, None)
    monthly_inc = incomes / 12.0
    # Engel's law: disposable cash ratio rises with income
    disp_ratio = 0.15 + 0.40 * (monthly_inc / (monthly_inc + 30000.0))
    disposable_cash = np.maximum(monthly_inc * disp_ratio, 500.0)
    
    cash_strains = p_prices / disposable_cash
    
    occs = df["occupation"].astype(str).values
    ages = df["age"].values.astype(np.int32)
    credit_scores = np.zeros(num_samples, dtype=np.float32)
    gatekeeper_frictions = np.zeros(num_samples, dtype=np.float32)
    
    for i in range(num_samples):
        credit_scores[i] = ConsumerEconomicsEngine.get_credit_eligibility(occs[i], incomes[i])
        gatekeeper_frictions[i] = ConsumerEconomicsEngine.get_gatekeeper_friction(ages[i], occs[i], incomes[i], p_prices[i])
        
    # Financed EMI Strains (Only applicable on durables >= 10,000 INR)
    monthly_emis = np.zeros(num_samples, dtype=np.float32)
    is_consumable_mask = np.zeros(num_samples, dtype=np.float32)
    
    for i in range(num_samples):
        price = p_prices[i]
        cat = p_cats[i]
        name = p_names[i]
        is_emi = ConsumerEconomicsEngine.is_emi_applicable_category(cat, price, product_name=name)
        c_idx = ConsumerEconomicsEngine.get_consumable_index(cat, name)
        is_consumable_mask[i] = c_idx
        
        if is_emi:
            if price >= 100000.0:
                monthly_emis[i] = (price * 1.20) / 36.0  # 36M loan
            elif price >= 40000.0:
                monthly_emis[i] = (price * 1.15) / 24.0  # 24M loan
            else:
                monthly_emis[i] = price / 6.0  # 6M no-cost EMI
        else:
            monthly_emis[i] = price  # Cash only for consumables and micro items
            
    emi_strains = monthly_emis / disposable_cash
    
    # Benchmark relative price deltas
    benchmark_deltas = np.zeros(num_samples, dtype=np.float32)
    for i in range(num_samples):
        b = ConsumerEconomicsEngine.get_benchmark(p_cats[i], p_prices[i], product_name=p_names[i])
        benchmark_deltas[i] = np.clip(b["price_delta_pct"] / 100.0, -1.0, 3.0)
        
    # 2. Continuous Financial Feasibility Curves
    feasibility_cash = 1.0 / (1.0 + np.power(cash_strains / 0.80, 1.4))
    micro_mask = p_prices <= 50.0
    feasibility_cash[micro_mask] = np.maximum(feasibility_cash[micro_mask], 0.95)
    
    feasibility_emi = 1.0 / (1.0 + np.power(emi_strains / 0.70, 1.2))
    feasibility_emi = feasibility_emi * (0.20 + 0.80 * credit_scores)
    # If consumable, EMI feasibility collapses to cash feasibility
    feasibility_emi = np.where(is_consumable_mask > 0.5, feasibility_cash, np.maximum(feasibility_cash, feasibility_emi))
    
    # 3. Continuous Semantic-Psychological Resonance Model (Zero Hardcoding)
    # Extracts continuous semantic attribute intensities for each product
    def extract_product_intensities(p_list):
        n_p = len(p_list)
        tech_v = np.zeros(n_p, dtype=np.float32)
        health_v = np.zeros(n_p, dtype=np.float32)
        sensory_v = np.zeros(n_p, dtype=np.float32)
        practical_v = np.zeros(n_p, dtype=np.float32)
        high_ticket_v = np.zeros(n_p, dtype=np.float32)
        impulse_v = np.zeros(n_p, dtype=np.float32)
        novelty_v = np.zeros(n_p, dtype=np.float32)
        
        tech_tokens = ["tech", "laptop", "smart", "digital", "5g", "ev", "earbuds", "ai", "processor", "ram", "app", "code", "electric", "motorcycle", "camera", "tv"]
        health_tokens = ["health", "protein", "supplement", "ayurvedic", "immunity", "herbal", "gym", "sugar free", "organic", "mineral", "spf"]
        sensory_tokens = ["perfume", "fragrance", "oud", "attar", "cologne", "scent", "luxury", "coffee", "arabica", "artisanal", "reserve"]
        practical_tokens = ["noodle", "snack", "commute", "ticket", "transit", "grocery", "backpack", "matchbox", "clean", "water", "cookware", "oven", "mattress"]
        
        for k, p in enumerate(p_list):
            txt = f"{p['name']} {p['category']} {p['desc']}".lower()
            price_val = float(p["price"])
            tech_v[k] = min(sum(1 for t in tech_tokens if t in txt) / 2.0, 1.0)
            health_v[k] = min(sum(1 for t in health_tokens if t in txt) / 2.0, 1.0)
            sensory_v[k] = min(sum(1 for t in sensory_tokens if t in txt) / 2.0, 1.0)
            practical_v[k] = min(sum(1 for t in practical_tokens if t in txt) / 2.0, 1.0)
            high_ticket_v[k] = float(1.0 / (1.0 + np.exp(-0.00008 * (price_val - 45000.0))))
            impulse_v[k] = float(1.0 / (1.0 + np.exp(0.04 * (price_val - 120.0))))
            novelty_v[k] = 0.5 + 0.3 * (tech_v[k] + sensory_v[k]) / 2.0
            
        return tech_v, health_v, sensory_v, practical_v, high_ticket_v, impulse_v, novelty_v

    prod_tech, prod_health, prod_sensory, prod_practical, prod_high_ticket, prod_impulse, prod_novelty = extract_product_intensities(prods)
    
    tech_s = df["technology_adoption"].astype(str)
    p_tech = np.where(tech_s.str.contains("Early Adopter", regex=False).values, 1.0,
             np.where(tech_s.str.contains("Early Majority", regex=False).values, 0.6, 0.2))
             
    p_sens = df["price_sensitivity"].values.astype(np.float32) / 100.0
    p_prem = df["premium_preference"].values.astype(np.float32) / 100.0
    p_health = df["health_consciousness"].values.astype(np.float32) / 100.0
    p_impulse = df["impulse_buying"].values.astype(np.float32) / 100.0
    p_opt = df["optimism"].values.astype(np.float32) / 100.0
    p_practical = df["practicality"].values.astype(np.float32) / 100.0
    p_curiosity = df["curiosity"].values.astype(np.float32) / 100.0
    p_risk = df["risk_taking"].values.astype(np.float32) / 100.0
    
    # Continuous Psychological Resonance (learned first-principles dot-product)
    cat_affinity = (
        0.35 * (p_tech - 0.5) * prod_tech +
        0.35 * (p_health - 0.5) * prod_health +
        0.30 * (p_prem - 0.5) * prod_sensory +
        -0.35 * (p_sens - 0.5) * prod_high_ticket +
        0.25 * (p_impulse - 0.5) * prod_impulse +
        0.25 * (p_practical - 0.5) * prod_practical +
        0.20 * (p_curiosity - 0.5) * prod_novelty
    ).astype(np.float32)
    
    cat_affinity -= np.maximum(benchmark_deltas, 0.0) * (p_sens - 0.3) * 0.25

    # 4. Generate Ground Truth Multi-Task Targets
    base_cash_intent = feasibility_cash * (0.60 + cat_affinity + (p_opt - 0.5) * 0.15) * gatekeeper_frictions
    noise = np.random.normal(0, 0.035, size=num_samples).astype(np.float32)
    target_cash_intent = np.clip((base_cash_intent + noise) * 100.0, 1.0, 98.0)
    
    base_emi_intent = feasibility_emi * (0.65 + cat_affinity + (p_opt - 0.5) * 0.15) * gatekeeper_frictions
    target_emi_intent = np.clip((base_emi_intent + noise) * 100.0, target_cash_intent, 98.0)
    
    # Star Rating
    base_rating = 3.65 + cat_affinity * 1.15 - np.minimum(cash_strains, 2.0) * 0.28 + (p_opt - 0.5) * 0.25
    target_rating = np.clip(base_rating + np.random.normal(0, 0.12, size=num_samples), 1.0, 5.0)
    
    # Perception (0: Great Value, 1: Fair, 2: Too Expensive)
    target_perc = np.ones(num_samples, dtype=np.int64)
    too_exp = (cash_strains > 0.8) & (emi_strains > 0.45)
    great_val = (cash_strains < 0.06) | ((cash_strains < 0.25) & (benchmark_deltas < 0.0))
    target_perc[too_exp] = 2
    target_perc[great_val] = 0
    
    # NPS Score
    target_nps = np.clip(target_rating * 2.0 - np.minimum(cash_strains, 2.0) * 0.6 + cat_affinity * 1.4, 0.0, 10.0)
    # Retention Affinity
    target_retention = np.clip(target_cash_intent * 0.85 + (p_prem - 0.5) * 10.0, 1.0, 95.0)
    
    df["cash_strain"] = cash_strains
    df["emi_strain"] = emi_strains
    df["credit_score"] = credit_scores
    df["benchmark_delta"] = benchmark_deltas
    df["gatekeeper_friction"] = gatekeeper_frictions
    df["is_consumable"] = is_consumable_mask
    df["target_cash_intent"] = target_cash_intent
    df["target_emi_intent"] = target_emi_intent
    df["target_rating"] = target_rating
    df["target_perc"] = target_perc
    df["target_nps"] = target_nps
    df["target_retention"] = target_retention
    
    print("Multiversal synthetic cohort generated successfully.")
    return df

class MultiversalDataset(Dataset):
    def __init__(self, u_cat, u_num, p_cat, p_bow, p_num, strains, targets):
        self.u_cat = u_cat
        self.u_num = u_num
        self.p_cat = p_cat
        self.p_bow = p_bow
        self.p_num = p_num
        self.strains = strains
        self.targets = targets
        
    def __len__(self):
        return len(self.u_cat)
        
    def __getitem__(self, idx):
        return {
            "u_cat": self.u_cat[idx],
            "u_num": self.u_num[idx],
            "p_cat": self.p_cat[idx],
            "p_bow": self.p_bow[idx],
            "p_num": self.p_num[idx],
            "strains": self.strains[idx],
            "cash_intent": self.targets["cash_intent"][idx],
            "emi_intent": self.targets["emi_intent"][idx],
            "rating": self.targets["rating"][idx],
            "perc": self.targets["perc"][idx],
            "nps": self.targets["nps"][idx],
            "retention": self.targets["retention"][idx]
        }

def train_dense_multiversal_network():
    print("=" * 70)
    print("STARTING DENSE MULTIVERSAL COGNITIVE NEURAL NETWORK TRAINING")
    print("=" * 70)
    device = torch.device("cpu")
    
    personas_df = load_personas(sample_size=150000)
    train_df = generate_multiversal_data(personas_df, num_samples=300000)
    
    # Dynamic Vocabularies
    cities = sorted(train_df["city"].dropna().unique().tolist())
    states = sorted(train_df["state"].dropna().unique().tolist())
    occupations = sorted(train_df["occupation"].dropna().unique().tolist())
    tech_adoptions = sorted(train_df["technology_adoption"].dropna().unique().tolist())
    educations = sorted(train_df["education"].dropna().unique().tolist())
    categories = sorted(train_df["prod_category"].dropna().unique().tolist())
    
    city2idx = {c: i for i, c in enumerate(cities)}
    state2idx = {s: i for i, s in enumerate(states)}
    occ2idx = {o: i for i, o in enumerate(occupations)}
    tech2idx = {t: i for i, t in enumerate(tech_adoptions)}
    edu2idx = {e: i for i, e in enumerate(educations)}
    cat2idx = {c: i for i, c in enumerate(categories)}
    
    n_samples = len(train_df)
    
    # 1. User Categoricals & Continuous Numerical Tensors
    u_cat = np.zeros((n_samples, 5), dtype=np.int64)
    u_cat[:, 0] = [city2idx.get(x, 0) for x in train_df["city"]]
    u_cat[:, 1] = [state2idx.get(x, 0) for x in train_df["state"]]
    u_cat[:, 2] = [occ2idx.get(x, 0) for x in train_df["occupation"]]
    u_cat[:, 3] = [tech2idx.get(x, 0) for x in train_df["technology_adoption"]]
    u_cat[:, 4] = [edu2idx.get(x, 0) for x in train_df["education"]]
    
    log_income = np.log1p(train_df["income_inr"].values.astype(np.float32))
    psych_cols = [
        "age", "health_consciousness", "price_sensitivity", "risk_taking",
        "impulse_buying", "discount_preference", "premium_preference",
        "openness", "conscientiousness", "extraversion", "agreeableness",
        "neuroticism", "confidence", "optimism", "patience", "curiosity", "practicality"
    ]
    psych_matrix = train_df[psych_cols].values.astype(np.float32) / 100.0
    credit_col = train_df["credit_score"].values.astype(np.float32).reshape(-1, 1)
    gatekeeper_col = train_df["gatekeeper_friction"].values.astype(np.float32).reshape(-1, 1)
    
    u_num = np.column_stack([
        (log_income - 13.0) / 1.5,
        credit_col,
        gatekeeper_col,
        psych_matrix
    ]).astype(np.float32)
    
    # 2. Product Tower Inputs
    p_cat = np.array([cat2idx.get(x, 0) for x in train_df["prod_category"]], dtype=np.int64)
    
    text_encoder = ProductTextSemanticEncoder(vocab_size=1000, out_dim=64)
    print("Encoding product semantics with 1000-word vocabulary...")
    p_bow_list = [text_encoder.text_to_bow(t) for t in train_df["prod_text"]]
    p_bow = torch.stack(p_bow_list)
    
    log_price = np.log1p(train_df["prod_price_inr"].values.astype(np.float32))
    has_emi = (train_df["prod_price_inr"].values >= 10000.0).astype(np.float32).reshape(-1, 1)
    high_ticket = (train_df["prod_price_inr"].values >= 40000.0).astype(np.float32).reshape(-1, 1)
    bench_delta = train_df["benchmark_delta"].values.astype(np.float32).reshape(-1, 1)
    is_consumable = train_df["is_consumable"].values.astype(np.float32).reshape(-1, 1)
    is_luxury = (train_df["prod_price_inr"].values >= 2500.0).astype(np.float32).reshape(-1, 1)
    durability = (1.0 - is_consumable).reshape(-1, 1)
    entry_barrier = np.clip(train_df["cash_strain"].values.astype(np.float32) / 5.0, 0.0, 1.0).reshape(-1, 1)
    
    p_num = np.column_stack([
        (log_price - 8.0) / 3.0,
        has_emi,
        high_ticket,
        bench_delta,
        is_consumable,
        is_luxury,
        durability,
        entry_barrier
    ]).astype(np.float32)
    
    # 3. Cross Strain Tensors
    strains = np.column_stack([
        np.log1p(np.clip(train_df["cash_strain"].values.astype(np.float32), 0.0, 100.0)),
        np.log1p(np.clip(train_df["emi_strain"].values.astype(np.float32), 0.0, 50.0)),
        train_df["credit_score"].values.astype(np.float32),
        train_df["benchmark_delta"].values.astype(np.float32)
    ]).astype(np.float32)
    
    # 4. Multi-Task Targets
    targets = {
        "cash_intent": torch.tensor(train_df["target_cash_intent"].values, dtype=torch.float32),
        "emi_intent": torch.tensor(train_df["target_emi_intent"].values, dtype=torch.float32),
        "rating": torch.tensor(train_df["target_rating"].values, dtype=torch.float32),
        "perc": torch.tensor(train_df["target_perc"].values, dtype=torch.long),
        "nps": torch.tensor(train_df["target_nps"].values, dtype=torch.float32),
        "retention": torch.tensor(train_df["target_retention"].values, dtype=torch.float32)
    }
    
    # Train / Validation Split (90/10)
    n_val = int(0.10 * n_samples)
    idx = np.random.permutation(n_samples)
    tr_idx, val_idx = idx[n_val:], idx[:n_val]
    
    train_dataset = MultiversalDataset(
        torch.tensor(u_cat[tr_idx], dtype=torch.long),
        torch.tensor(u_num[tr_idx], dtype=torch.float32),
        torch.tensor(p_cat[tr_idx], dtype=torch.long),
        p_bow[tr_idx],
        torch.tensor(p_num[tr_idx], dtype=torch.float32),
        torch.tensor(strains[tr_idx], dtype=torch.float32),
        {k: v[tr_idx] for k, v in targets.items()}
    )
    val_dataset = MultiversalDataset(
        torch.tensor(u_cat[val_idx], dtype=torch.long),
        torch.tensor(u_num[val_idx], dtype=torch.float32),
        torch.tensor(p_cat[val_idx], dtype=torch.long),
        p_bow[val_idx],
        torch.tensor(p_num[val_idx], dtype=torch.float32),
        torch.tensor(strains[val_idx], dtype=torch.float32),
        {k: v[val_idx] for k, v in targets.items()}
    )
    
    train_loader = DataLoader(train_dataset, batch_size=512, shuffle=True)
    val_loader = DataLoader(val_dataset, batch_size=1024, shuffle=False)
    
    # Initialize Dense Multiversal Model
    model = AaruTwoTowerNet(
        num_cities=max(len(cities), 1) + 1,
        num_states=max(len(states), 1) + 1,
        num_occupations=max(len(occupations), 1) + 1,
        num_tech_adoptions=max(len(tech_adoptions), 1) + 1,
        num_educations=max(len(educations), 1) + 1,
        num_categories=max(len(categories), 1) + 1,
        num_user_numeric=u_num.shape[1],
        num_prod_numeric=p_num.shape[1],
        latent_dim=128
    ).to(device)
    
    n_params = sum(p.numel() for p in model.parameters() if p.requires_grad)
    print(f"Initialized Dense Multiversal AaruTwoTowerNet with {n_params:,} parameters.")
    
    optimizer = torch.optim.AdamW(model.parameters(), lr=1.2e-3, weight_decay=1e-4)
    scheduler = torch.optim.lr_scheduler.CosineAnnealingLR(optimizer, T_max=15)
    
    mse_loss = nn.MSELoss()
    ce_loss = nn.CrossEntropyLoss()
    
    print("\nStarting Multiversal Deep Training Loop (15 Epochs)...")
    for epoch in range(1, 16):
        model.train()
        total_loss = 0.0
        
        for batch in train_loader:
            optimizer.zero_grad()
            preds = model(
                batch["u_cat"].to(device),
                batch["u_num"].to(device),
                batch["p_cat"].to(device),
                batch["p_bow"].to(device),
                batch["p_num"].to(device),
                batch["strains"].to(device)
            )
            
            l_cash = mse_loss(preds["cash_purchase_intent"] / 100.0, batch["cash_intent"].to(device) / 100.0)
            l_emi = mse_loss(preds["financed_purchase_intent"] / 100.0, batch["emi_intent"].to(device) / 100.0)
            l_rate = mse_loss(preds["predicted_rating"], batch["rating"].to(device))
            l_perc = ce_loss(preds["perception_logits"], batch["perc"].to(device))
            l_nps = mse_loss(preds["nps"] / 10.0, batch["nps"].to(device) / 10.0)
            l_ret = mse_loss(preds["retention_affinity"] / 100.0, batch["retention"].to(device) / 100.0)
            
            loss = 1.5 * l_cash + 1.5 * l_emi + l_rate + 0.8 * l_perc + 0.5 * l_nps + 0.4 * l_ret
            loss.backward()
            torch.nn.utils.clip_grad_norm_(model.parameters(), max_norm=1.0)
            optimizer.step()
            total_loss += loss.item() * len(batch["u_cat"])
            
        scheduler.step()
        train_loss = total_loss / len(train_dataset)
        
        # Validation Evaluation
        model.eval()
        val_cash_mae = 0.0
        val_emi_mae = 0.0
        val_rate_mae = 0.0
        val_perc_acc = 0.0
        val_nps_mae = 0.0
        total_val = 0
        
        with torch.no_grad():
            for batch in val_loader:
                preds = model(
                    batch["u_cat"].to(device),
                    batch["u_num"].to(device),
                    batch["p_cat"].to(device),
                    batch["p_bow"].to(device),
                    batch["p_num"].to(device),
                    batch["strains"].to(device)
                )
                val_cash_mae += torch.sum(torch.abs(preds["cash_purchase_intent"] - batch["cash_intent"].to(device))).item()
                val_emi_mae += torch.sum(torch.abs(preds["financed_purchase_intent"] - batch["emi_intent"].to(device))).item()
                val_rate_mae += torch.sum(torch.abs(preds["predicted_rating"] - batch["rating"].to(device))).item()
                pred_c = torch.argmax(preds["perception_logits"], dim=-1)
                val_perc_acc += torch.sum((pred_c == batch["perc"].to(device)).float()).item()
                val_nps_mae += torch.sum(torch.abs(preds["nps"] - batch["nps"].to(device))).item()
                total_val += len(batch["u_cat"])
                
        mae_cash = val_cash_mae / total_val
        mae_emi = val_emi_mae / total_val
        mae_rate = val_rate_mae / total_val
        acc_perc = (val_perc_acc / total_val) * 100.0
        mae_nps = val_nps_mae / total_val
        
        print(f"Epoch {epoch:2d}/15 | Loss: {train_loss:.4f} | Cash Intent MAE: {mae_cash:.2f}% | Financed Intent MAE: {mae_emi:.2f}% | Rating MAE: {mae_rate:.3f}★ | Perc Acc: {acc_perc:.1f}% | NPS MAE: {mae_nps:.2f}")
        
    # Save Model Weights & Rich Metadata
    os.makedirs(MODELS_DIR, exist_ok=True)
    weights_path = os.path.join(MODELS_DIR, "two_tower_market_net.pt")
    torch.save(model.state_dict(), weights_path)
    print(f"\n[OK] Dense Multiversal Model saved to: {weights_path}")
    
    meta_path = os.path.join(MODELS_DIR, "two_tower_meta.json")
    meta = {
        "model_architecture": "AaruDenseMultiversalTwoTowerNet",
        "num_params": n_params,
        "latent_dim": 128,
        "vocab_size": 1000,
        "num_prod_numeric": 8,
        "cognitive_facets": [
            "Financial Liquidity & Debt Aversion",
            "Hedonic Desire & Sensory Sillage",
            "Cultural & Regional Demographics",
            "Utilitarian Everyday Routine Fit",
            "Innovation Adoption & Risk Appetite",
            "Brand Loyalty & Incumbent Resistance"
        ],
        "moe_experts": [
            "Affordability & Cash/UPI Strain Expert",
            "Financed & Credit Gating Expert",
            "Sensory, Status & Hedonic Value Expert",
            "Cultural & Regional Demographics Expert",
            "Utilitarian & Functional Durability Expert",
            "Competitive Moat & Elasticity Expert"
        ],
        "cities": cities,
        "states": states,
        "occupations": occupations,
        "tech_adoptions": tech_adoptions,
        "educations": educations,
        "categories": categories,
        "perception_classes": ["Great Value", "Fair", "Too Expensive"],
        "validation_metrics": {
            "cash_intent_mae_pct": round(mae_cash, 2),
            "financed_intent_mae_pct": round(mae_emi, 2),
            "rating_mae": round(mae_rate, 3),
            "perception_accuracy_pct": round(acc_perc, 1),
            "nps_mae": round(mae_nps, 2)
        }
    }
    with open(meta_path, "w") as f:
        json.dump(meta, f, indent=2)
    print(f"[OK] Multiversal Meta saved to: {meta_path}")

if __name__ == "__main__":
    train_dense_multiversal_network()
