import os
import sys
import json
import numpy as np
import pandas as pd
import duckdb
import torch
import torch.nn as nn
from torch.utils.data import Dataset, DataLoader
from typing import Dict, List, Tuple

# Add workspace to path
sys.path.insert(0, r"D:\AARU")
from aaru.deep_network import AaruDeepMarketNet

MODELS_DIR = r"D:\AARU\models"
PARQUET_DIR = r"D:\AARU\data\parquet"

# Diverse Product Universe for Training Interactions
PRODUCT_CATALOG = [
    # Micro-Impulse (1 - 50)
    {"name": "Mint Gum", "category": "Packaged Snack", "price": 1.0, "novelty": "Standard", "target_audience": ["Student", "Freelancer", "General"]},
    {"name": "Masala Chips", "category": "Packaged Snack", "price": 20.0, "novelty": "Standard", "target_audience": ["General"]},
    {"name": "Single-Serve Energy Bar", "category": "Packaged Snack", "price": 40.0, "novelty": "Standard", "target_audience": ["General", "Student"]},
    {"name": "Metro Ticket App Ride", "category": "Cab Booking App", "price": 30.0, "novelty": "Standard", "target_audience": ["General"]},
    
    # Mass Convenience (50 - 500)
    {"name": "Instant Masala Noodles 4-Pack", "category": "Instant Noodles", "price": 80.0, "novelty": "Standard", "target_audience": ["Student", "Homemaker", "General"]},
    {"name": "Herbal Hair Oil 200ml", "category": "Ayurvedic Supplement", "price": 160.0, "novelty": "Standard", "target_audience": ["General", "Homemaker"]},
    {"name": "OTT Monthly Mobile Plan", "category": "OTT Subscription", "price": 199.0, "novelty": "Standard", "target_audience": ["Student", "Software Engineer", "Content Creator"]},
    {"name": "City Cab Ride 8km", "category": "Cab Booking App", "price": 220.0, "novelty": "Standard", "target_audience": ["General"]},
    {"name": "Premium Energy Drink 350ml", "category": "Energy Drink", "price": 125.0, "novelty": "Standard", "target_audience": ["Student", "Content Creator", "Fitness"]},
    {"name": "Chyawanprash Immunity Booster", "category": "Ayurvedic Supplement", "price": 395.0, "novelty": "Standard", "target_audience": ["Homemaker", "Elderly", "General"]},
    
    # Aspirational Consumer Goods (500 - 5,000)
    {"name": "Cotton Casual Slim-Fit Jeans", "category": "Jeans", "price": 1899.0, "novelty": "Standard", "target_audience": ["Student", "Content Creator", "Software Engineer"]},
    {"name": "College & Daily Commute Backpack", "category": "Backpack", "price": 1499.0, "novelty": "Standard", "target_audience": ["Student", "Freelancer", "Teacher"]},
    {"name": "Whey Isolate Protein Powder 1kg", "category": "Protein Powder", "price": 2999.0, "novelty": "Standard", "target_audience": ["Fitness", "Software Engineer", "Content Creator"]},
    {"name": "Full Stack Python Bootcamp", "category": "Online Course", "price": 3499.0, "novelty": "High", "target_audience": ["Student", "Freelancer", "Software Engineer"]},
    {"name": "Cushioned Running Sneakers", "category": "Sneakers", "price": 3999.0, "novelty": "Standard", "target_audience": ["General", "Fitness"]},
    {"name": "Annual OTT Ultra 4K Family Pack", "category": "OTT Subscription", "price": 1499.0, "novelty": "Standard", "target_audience": ["Business Owner", "Software Engineer", "Doctor"]},
    
    # Consumer Electronics & Home Appliances (5,000 - 45,000)
    {"name": "AMOLED Fitness Smartwatch", "category": "Smartwatch", "price": 4999.0, "novelty": "High", "target_audience": ["General", "Software Engineer"]},
    {"name": "Digital Touch Air Fryer 5.5L", "category": "Air Fryer", "price": 6999.0, "novelty": "High", "target_audience": ["Homemaker", "Doctor", "Software Engineer"]},
    {"name": "Mid-Range 5G Smartphone", "category": "Smartphone", "price": 19999.0, "novelty": "High", "target_audience": ["General"]},
    {"name": "Noise Cancelling Wireless Headphones", "category": "Electronics", "price": 12999.0, "novelty": "High", "target_audience": ["Software Engineer", "Content Creator", "Student"]},
    
    # High-Involvement Tech & Mobility (45,000 - 2,00,000)
    {"name": "Thin & Light Productivity Laptop", "category": "Laptop", "price": 58990.0, "novelty": "High", "target_audience": ["Software Engineer", "Student", "Doctor", "Business Owner"]},
    {"name": "StrideOne S2 Smart EV Scooter", "category": "Electric Scooter", "price": 89999.0, "novelty": "High", "target_audience": ["General", "Commuter"]},
    {"name": "Flagship Pro Smartphone 256GB", "category": "Smartphone", "price": 79999.0, "novelty": "High", "target_audience": ["Business Owner", "Doctor", "Lawyer", "Software Engineer"]},
    
    # Capital Investments (5,00,000 - 2,50,00,000)
    {"name": "Compact SUV Petrol Automatic", "category": "Automotive", "price": 1150000.0, "novelty": "Standard", "target_audience": ["Business Owner", "Doctor", "Software Engineer", "Government Employee"]},
    {"name": "Luxury 3BHK Gated Villa", "category": "Real Estate", "price": 25000000.0, "novelty": "Standard", "target_audience": ["Business Owner", "Doctor", "Lawyer"]}
]

def load_diverse_personas(sample_size: int = 50000) -> pd.DataFrame:
    """
    Loads pure human demographic & financial profiles from Parquet files.
    Completely ignores legacy random rating/intent columns.
    """
    print(f"Loading {sample_size:,} personas from parquet files...")
    con = duckdb.connect()
    
    # Select pure persona demographic, financial, and psychographic attributes
    query = f"""
        SELECT 
            persona_id, age, gender, city, state, occupation, education,
            income_inr, technology_adoption, health_consciousness,
            price_sensitivity, risk_taking, impulse_buying, discount_preference,
            premium_preference, openness, conscientiousness, extraversion,
            agreeableness, neuroticism, confidence, optimism, patience,
            curiosity, practicality
        FROM read_parquet('{PARQUET_DIR}/personas_part_*.parquet')
        USING SAMPLE {sample_size}
    """
    df = con.execute(query).df()
    print(f"Loaded {len(df):,} diverse persona profiles.")
    return df

def generate_interaction_ground_truth(personas_df: pd.DataFrame, num_interactions: int = 150000) -> pd.DataFrame:
    """
    Generates realistic interaction samples pairing real Personas with diverse Products
    following first-principles consumer economics:
    Affordability Strain = Price / Monthly Disposable Cash
    Category Relevance = Psychographic & Occupational alignment
    """
    print(f"Synthesizing {num_interactions:,} realistic consumer interactions...")
    np.random.seed(42)
    
    # Sample random personas with replacement
    sampled_indices = np.random.choice(len(personas_df), size=num_interactions, replace=True)
    df = personas_df.iloc[sampled_indices].copy().reset_index(drop=True)
    
    # Sample random products
    product_indices = np.random.choice(len(PRODUCT_CATALOG), size=num_interactions, replace=True)
    products = [PRODUCT_CATALOG[i] for i in product_indices]
    
    p_names = [p["name"] for p in products]
    p_cats = [p["category"] for p in products]
    p_prices = np.array([p["price"] for p in products], dtype=np.float32)
    p_novelties = [p["novelty"] for p in products]
    
    df["product_name"] = p_names
    df["product_category"] = p_cats
    df["product_price_inr"] = p_prices
    df["product_novelty"] = p_novelties
    
    # 1. First-Principles Financial Capacity
    incomes = np.clip(df["income_inr"].values.astype(np.float32), 15000.0, None)
    monthly_inc = incomes / 12.0
    
    # Living expenses scaling with tier & base income
    # Lower income personas spend higher % of income on basics (Engel's Law)
    disp_ratio = 0.15 + 0.40 * (monthly_inc / (monthly_inc + 30000.0))
    # Minimum disposable pocket money for students/entry earners
    disposable_inc = np.maximum(monthly_inc * disp_ratio, 500.0)
    
    # Affordability Strain = Price / Monthly Disposable Income
    strain = p_prices / disposable_inc
    df["strain_ratio"] = strain
    
    # 2. Continuous Financial Feasibility Curve
    # Smooth sigmoid-like economic elasticity
    # strain < 0.05 -> Feasibility ~ 0.95 (effortless purchase)
    # strain = 1.0  -> Feasibility ~ 0.50 (costs 1 full month of savings)
    # strain = 5.0  -> Feasibility ~ 0.10 (severe budget stretch, requires EMI/loans)
    # strain > 20.0 -> Feasibility ~ 0.01 (impossible for this persona)
    financial_feasibility = 1.0 / (1.0 + np.power(strain / 0.85, 1.3))
    # Ensure micro-tickets (like ₹1 gum, ₹20 snack) have high feasibility for everyone
    micro_mask = p_prices <= 50.0
    financial_feasibility[micro_mask] = np.maximum(financial_feasibility[micro_mask], 0.95)
    
    # 3. Psychographic & Category Relevance
    occ = df["occupation"].astype(str).values
    tech_s = df["technology_adoption"].astype(str)
    p_tech = np.where(tech_s.str.contains("Early Adopter", regex=False).values, 1.0,
             np.where(tech_s.str.contains("Early Majority", regex=False).values, 0.6, 0.2))
    
    p_sens = df["price_sensitivity"].values.astype(np.float32) / 100.0
    p_health = df["health_consciousness"].values.astype(np.float32) / 100.0
    p_prem = df["premium_preference"].values.astype(np.float32) / 100.0
    p_impulse = df["impulse_buying"].values.astype(np.float32) / 100.0
    p_opt = df["optimism"].values.astype(np.float32) / 100.0
    p_open = df["openness"].values.astype(np.float32) / 100.0
    
    # Category affinity calculation
    cat_affinity = np.zeros(num_interactions, dtype=np.float32)
    
    for i in range(num_interactions):
        cat = p_cats[i]
        o = occ[i]
        
        # Student specific affinities
        if o == "Student":
            if cat in ["Online Course", "Instant Noodles", "Packaged Snack", "Backpack", "Smartwatch"]:
                cat_affinity[i] += 0.35
            elif cat in ["Automotive", "Real Estate", "Ayurvedic Supplement"]:
                cat_affinity[i] -= 0.45
                
        # Business Owner specific affinities
        elif o == "Business Owner":
            if cat in ["Real Estate", "Automotive", "Laptop", "Smartphone"]:
                cat_affinity[i] += 0.30
            elif cat in ["Instant Noodles", "Online Course"]:
                cat_affinity[i] -= 0.20
                
        # Software Engineer / Content Creator
        elif o in ["Software Engineer", "Content Creator"]:
            if cat in ["Laptop", "Smartwatch", "Electronics", "OTT Subscription", "Electric Scooter"]:
                cat_affinity[i] += 0.30
                
        # Homemaker
        elif o == "Homemaker":
            if cat in ["Air Fryer", "Packaged Snack", "Instant Noodles", "Ayurvedic Supplement"]:
                cat_affinity[i] += 0.35
            elif cat in ["Online Course", "Sneakers"]:
                cat_affinity[i] -= 0.15

        # Category psychographics
        if cat in ["Protein Powder", "Ayurvedic Supplement"]:
            cat_affinity[i] += (p_health[i] - 0.5) * 0.40
        if cat in ["Laptop", "Electric Scooter", "Smartwatch", "Smartphone"]:
            cat_affinity[i] += (p_tech[i] - 0.5) * 0.35
        if p_prices[i] >= 20000.0:
            cat_affinity[i] += (p_prem[i] - 0.5) * 0.25
            cat_affinity[i] -= (p_sens[i] - 0.5) * 0.30
        if p_prices[i] <= 100.0:
            cat_affinity[i] += (p_impulse[i] - 0.5) * 0.30

    # 4. Synthesize Ground Truth Targets
    # A. Purchase Intent [0.0 - 100.0]
    base_intent = financial_feasibility * (0.60 + cat_affinity + (p_opt - 0.5) * 0.15)
    # Add realistic continuous human variation (Gaussian noise)
    noise = np.random.normal(0, 0.05, size=num_interactions).astype(np.float32)
    intent_pct = np.clip((base_intent + noise) * 100.0, 1.0, 98.0)
    
    # B. Star Rating [1.0 - 5.0]
    # Rating depends on product fit, value perception, and optimism
    base_rating = 3.65 + cat_affinity * 1.2 - np.minimum(strain, 2.0) * 0.35 + (p_opt - 0.5) * 0.4
    rating_noise = np.random.normal(0, 0.2, size=num_interactions).astype(np.float32)
    rating_given = np.clip(base_rating + rating_noise, 1.0, 5.0)
    
    # C. Price Perception (0: Great Value, 1: Fair, 2: Too Expensive)
    perception_target = np.ones(num_interactions, dtype=np.int64) # Default Fair
    too_expensive = (strain > 0.8) | ((strain > 0.35) & (p_sens > 0.60))
    great_value = (strain < 0.06) | ((strain < 0.25) & (p_sens < 0.35))
    perception_target[too_expensive] = 2
    perception_target[great_value] = 0
    
    # D. NPS Score [0.0 - 10.0]
    base_nps = rating_given * 2.0 - np.minimum(strain, 2.0) * 0.7 + cat_affinity * 1.5
    nps_noise = np.random.normal(0, 0.4, size=num_interactions).astype(np.float32)
    nps_score = np.clip(base_nps + nps_noise, 0.0, 10.0)
    
    df["target_intent"] = intent_pct
    df["target_rating"] = rating_given
    df["target_perception"] = perception_target
    df["target_nps"] = nps_score
    
    print("Interaction dataset generated successfully.")
    return df

class MarketInteractionDataset(Dataset):
    def __init__(self, cat_tensor: torch.Tensor, num_tensor: torch.Tensor, targets: Dict[str, torch.Tensor]):
        self.cat_tensor = cat_tensor
        self.num_tensor = num_tensor
        self.targets = targets
        
    def __len__(self):
        return len(self.cat_tensor)
        
    def __getitem__(self, idx):
        return {
            "cat": self.cat_tensor[idx],
            "num": self.num_tensor[idx],
            "rating": self.targets["rating"][idx],
            "intent": self.targets["intent"][idx],
            "perception": self.targets["perception"][idx],
            "nps": self.targets["nps"][idx]
        }

def train_market_neural_network():
    device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
    print(f"Training AaruDeepMarketNet on device: {device}")
    
    # 1. Load Persona Profiles and Synthesize Interactions
    personas_df = load_diverse_personas(sample_size=60000)
    train_df = generate_interaction_ground_truth(personas_df, num_interactions=120000)
    
    # 2. Build Categorical Vocabularies
    cities = sorted(train_df["city"].dropna().unique().tolist())
    states = sorted(train_df["state"].dropna().unique().tolist())
    occupations = sorted(train_df["occupation"].dropna().unique().tolist())
    tech_adoptions = sorted(train_df["technology_adoption"].dropna().unique().tolist())
    educations = sorted(train_df["education"].dropna().unique().tolist())
    categories = sorted(train_df["product_category"].dropna().unique().tolist())
    
    city2idx = {c: i for i, c in enumerate(cities)}
    state2idx = {s: i for i, s in enumerate(states)}
    occ2idx = {o: i for i, o in enumerate(occupations)}
    tech2idx = {t: i for i, t in enumerate(tech_adoptions)}
    edu2idx = {e: i for i, e in enumerate(educations)}
    cat2idx = {c: i for i, c in enumerate(categories)}
    
    # Encode categoricals
    cat_indices = np.zeros((len(train_df), 6), dtype=np.int64)
    cat_indices[:, 0] = [city2idx.get(x, 0) for x in train_df["city"]]
    cat_indices[:, 1] = [state2idx.get(x, 0) for x in train_df["state"]]
    cat_indices[:, 2] = [occ2idx.get(x, 0) for x in train_df["occupation"]]
    cat_indices[:, 3] = [tech2idx.get(x, 0) for x in train_df["technology_adoption"]]
    cat_indices[:, 4] = [edu2idx.get(x, 0) for x in train_df["education"]]
    cat_indices[:, 5] = [cat2idx.get(x, 0) for x in train_df["product_category"]]
    
    # 3. Build & Normalize Numeric Features
    # Log transformations for financial features
    log_income = np.log1p(train_df["income_inr"].values.astype(np.float32))
    log_price = np.log1p(train_df["product_price_inr"].values.astype(np.float32))
    log_strain = np.log1p(np.clip(train_df["strain_ratio"].values.astype(np.float32), 0.0, 100.0))
    affordability_idx = 1.0 / (1.0 + train_df["strain_ratio"].values.astype(np.float32))
    
    psych_cols = [
        "age", "health_consciousness", "price_sensitivity", "risk_taking",
        "impulse_buying", "discount_preference", "premium_preference",
        "openness", "conscientiousness", "extraversion", "agreeableness",
        "neuroticism", "confidence", "optimism", "patience", "curiosity", "practicality"
    ]
    psych_matrix = train_df[psych_cols].values.astype(np.float32) / 100.0
    
    # Interaction cross-features
    price_sens_strain = psych_matrix[:, 2] * np.minimum(train_df["strain_ratio"].values.astype(np.float32), 5.0)
    prem_pref_strain = psych_matrix[:, 6] / (1.0 + train_df["strain_ratio"].values.astype(np.float32))
    
    num_features = np.column_stack([
        (log_income - 13.0) / 1.5,
        (log_price - 8.0) / 3.0,
        log_strain,
        affordability_idx,
        price_sens_strain,
        prem_pref_strain,
        psych_matrix
    ]).astype(np.float32)
    
    num_numeric_features = num_features.shape[1]
    print(f"Extracted {num_numeric_features} continuous & interaction features.")
    
    # 4. Create PyTorch DataLoader
    cat_tensor = torch.tensor(cat_indices, dtype=torch.long)
    num_tensor = torch.tensor(num_features, dtype=torch.float32)
    targets = {
        "rating": torch.tensor(train_df["target_rating"].values, dtype=torch.float32),
        "intent": torch.tensor(train_df["target_intent"].values, dtype=torch.float32),
        "perception": torch.tensor(train_df["target_perception"].values, dtype=torch.long),
        "nps": torch.tensor(train_df["target_nps"].values, dtype=torch.float32)
    }
    
    # Split train / validation (90 / 10)
    n_samples = len(train_df)
    n_val = int(0.10 * n_samples)
    indices = np.random.permutation(n_samples)
    train_idx, val_idx = indices[n_val:], indices[:n_val]
    
    train_dataset = MarketInteractionDataset(
        cat_tensor[train_idx], num_tensor[train_idx],
        {k: v[train_idx] for k, v in targets.items()}
    )
    val_dataset = MarketInteractionDataset(
        cat_tensor[val_idx], num_tensor[val_idx],
        {k: v[val_idx] for k, v in targets.items()}
    )
    
    train_loader = DataLoader(train_dataset, batch_size=512, shuffle=True)
    val_loader = DataLoader(val_dataset, batch_size=1024, shuffle=False)
    
    # 5. Initialize Model
    model = AaruDeepMarketNet(
        num_cities=max(len(cities), 1) + 1,
        num_states=max(len(states), 1) + 1,
        num_occupations=max(len(occupations), 1) + 1,
        num_tech_adoptions=max(len(tech_adoptions), 1) + 1,
        num_educations=max(len(educations), 1) + 1,
        num_categories=max(len(categories), 1) + 1,
        num_numeric_features=num_numeric_features,
        embed_dim=16,
        hidden_dims=(512, 256, 128, 64)
    ).to(device)
    
    num_params = sum(p.numel() for p in model.parameters() if p.requires_grad)
    print(f"Initialized AaruDeepMarketNet with {num_params:,} trainable parameters.")
    
    optimizer = torch.optim.AdamW(model.parameters(), lr=1.5e-3, weight_decay=1e-4)
    scheduler = torch.optim.lr_scheduler.CosineAnnealingLR(optimizer, T_max=15)
    
    mse_loss = nn.MSELoss()
    ce_loss = nn.CrossEntropyLoss()
    
    # 6. Training Loop
    epochs = 15
    print("\nStarting Deep Neural Network Training...")
    for epoch in range(1, epochs + 1):
        model.train()
        total_loss = 0.0
        
        for batch in train_loader:
            b_cat = batch["cat"].to(device)
            b_num = batch["num"].to(device)
            t_rating = batch["rating"].to(device)
            t_intent = batch["intent"].to(device)
            t_perc = batch["perception"].to(device)
            t_nps = batch["nps"].to(device)
            
            optimizer.zero_grad()
            preds = model(b_cat, b_num)
            
            # Multi-task loss
            l_rating = mse_loss(preds["rating"], t_rating)
            l_intent = mse_loss(preds["purchase_intent"] / 100.0, t_intent / 100.0)
            l_perc = ce_loss(preds["perception_logits"], t_perc)
            l_nps = mse_loss(preds["nps"] / 10.0, t_nps / 10.0)
            
            loss = l_rating + 2.0 * l_intent + 0.8 * l_perc + 0.8 * l_nps
            loss.backward()
            torch.nn.utils.clip_grad_norm_(model.parameters(), max_norm=1.0)
            optimizer.step()
            
            total_loss += loss.item() * len(b_cat)
            
        scheduler.step()
        train_loss = total_loss / len(train_dataset)
        
        # Validation Evaluation
        model.eval()
        val_rating_mae = 0.0
        val_intent_mae = 0.0
        val_perc_acc = 0.0
        val_total = 0
        
        with torch.no_grad():
            for batch in val_loader:
                b_cat = batch["cat"].to(device)
                b_num = batch["num"].to(device)
                preds = model(b_cat, b_num)
                
                val_rating_mae += torch.sum(torch.abs(preds["rating"] - batch["rating"].to(device))).item()
                val_intent_mae += torch.sum(torch.abs(preds["purchase_intent"] - batch["intent"].to(device))).item()
                
                pred_classes = torch.argmax(preds["perception_logits"], dim=-1)
                val_perc_acc += torch.sum((pred_classes == batch["perception"].to(device)).float()).item()
                val_total += len(b_cat)
                
        mae_rating = val_rating_mae / val_total
        mae_intent = val_intent_mae / val_total
        acc_perc = (val_perc_acc / val_total) * 100.0
        
        print(f"Epoch {epoch:2d}/{epochs} | Train Loss: {train_loss:.4f} | Val Rating MAE: {mae_rating:.3f}★ | Val Intent MAE: {mae_intent:.2f}% | Perc Acc: {acc_perc:.1f}%")
        
    # 7. Save Model & Meta Artifacts
    os.makedirs(MODELS_DIR, exist_ok=True)
    weights_path = os.path.join(MODELS_DIR, "deep_market_net.pt")
    torch.save(model.state_dict(), weights_path)
    print(f"\nModel weights saved successfully to: {weights_path}")
    
    meta_info = {
        "num_params": num_params,
        "num_numeric_features": num_numeric_features,
        "cities": cities,
        "states": states,
        "occupations": occupations,
        "tech_adoptions": tech_adoptions,
        "educations": educations,
        "categories": categories,
        "perception_classes": ["Great Value", "Fair", "Too Expensive"],
        "validation_metrics": {
            "rating_mae": round(float(mae_rating), 3),
            "intent_mae_pct": round(float(mae_intent), 2),
            "perception_accuracy_pct": round(float(acc_perc), 1)
        }
    }
    
    meta_path = os.path.join(MODELS_DIR, "deep_network_meta.json")
    with open(meta_path, "w") as f:
        json.dump(meta_info, f, indent=2)
    print(f"Meta vocabulary saved to: {meta_path}")

if __name__ == "__main__":
    train_market_neural_network()
