import os
import sys
import time
import json
import duckdb
import numpy as np
import pandas as pd
import xgboost as xgb
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
from sklearn.model_selection import train_test_split
from sklearn.metrics import mean_squared_error, mean_absolute_error, r2_score, accuracy_score
import subprocess

PARQUET_PATH = "D:/AARU/data/parquet/personas_part_*.parquet"
MODELS_DIR = r"D:\AARU\models"
SAMPLE_SIZE = 1_000_000  # 1 Million representative sample

NUM_FEATURES = [
    'age', 'income_inr', 'children', 'online_shopping_pct', 'offline_shopping_pct',
    'health_consciousness', 'social_media_usage', 'brand_loyalty', 'price_sensitivity',
    'risk_taking', 'impulse_buying', 'discount_preference', 'premium_preference',
    'openness', 'conscientiousness', 'extraversion', 'agreeableness', 'neuroticism',
    'confidence', 'optimism', 'patience', 'curiosity', 'practicality', 'emotional_score',
    'trust_in_online_reviews', 'influencer_susceptibility', 'test_product_price_inr',
    'days_used_before_review'
]

CAT_FEATURES = [
    'gender', 'city', 'state', 'occupation', 'education', 'marital_status',
    'lifestyle', 'shopping_frequency', 'technology_adoption', 'payment_method',
    'vehicle', 'food_preference', 'political_interest', 'test_product_category',
    'test_price_tier', 'test_product_novelty', 'trial_channel', 'ad_influence_channel'
]

ALL_FEATURES = NUM_FEATURES + CAT_FEATURES

def show_windows_popup(title, message):
    """Triggers an OS-level desktop notification popup on Windows."""
    try:
        ps_cmd = f"""
        [System.Reflection.Assembly]::LoadWithPartialName('System.Windows.Forms') | Out-Null
        [System.Windows.Forms.MessageBox]::Show('{message}', '{title}', [System.Windows.Forms.MessageBoxButtons]::OK, [System.Windows.Forms.MessageBoxIcon]::Information)
        """
        subprocess.Popen(["powershell", "-NoProfile", "-Command", ps_cmd])
        print("[*] Desktop popup notification triggered successfully!")
    except Exception as e:
        print(f"[!] Could not display popup: {e}")

def main():
    os.makedirs(MODELS_DIR, exist_ok=True)
    start_total = time.time()
    
    print("=" * 70)
    print("AARU STAGE 1: QUANTITATIVE MARKET PREDICTOR (XGBOOST CUDA ENGINE)")
    print(f"Dataset Scope: 14.7 Million Personas | Training Sample: {SAMPLE_SIZE:,} rows")
    print("=" * 70)
    sys.stdout.flush()

    # 1. Load representative training sample via DuckDB
    print("[1/5] Extracting 1,000,000 balanced records from Parquet dataset...")
    t0 = time.time()
    con = duckdb.connect()
    
    query = f"""
        SELECT 
            {', '.join(ALL_FEATURES)},
            rating_given,
            purchase_intent_pct,
            nps_score,
            price_perception
        FROM read_parquet('{PARQUET_PATH}')
        USING SAMPLE {SAMPLE_SIZE} (reservoir)
    """
    df = con.execute(query).df()
    print(f"      Extracted {len(df):,} rows in {time.time() - t0:.2f} seconds!")
    sys.stdout.flush()

    # 2. Preprocess Categorical Variables
    print("[2/5] Preparing feature matrix and categorical encoding...")
    cat_mappings = {}
    for col in CAT_FEATURES:
        df[col] = df[col].astype(str).fillna("Unknown")
        categories = sorted(df[col].unique().tolist())
        cat_mappings[col] = categories
        df[col] = pd.Categorical(df[col], categories=categories)
        
    for col in NUM_FEATURES:
        df[col] = pd.to_numeric(df[col], errors='coerce').fillna(0)
        
    # Map target price_perception
    perception_categories = sorted(df['price_perception'].dropna().unique().tolist())
    price_perception_map = {name: i for i, name in enumerate(perception_categories)}
    y_perception = df['price_perception'].map(price_perception_map).fillna(0).astype(int).values
    
    X = df[ALL_FEATURES]
    y_rating = df['rating_given'].values.astype(np.float32)
    y_intent = df['purchase_intent_pct'].values.astype(np.float32)
    
    # Train / Test split (80% Train, 20% Held-out Test)
    X_train, X_test, y_r_train, y_r_test, y_i_train, y_i_test, y_p_train, y_p_test = train_test_split(
        X, y_rating, y_intent, y_perception, test_size=0.20, random_state=42
    )
    print(f"      Train set: {len(X_train):,} samples | Test set: {len(X_test):,} samples")
    sys.stdout.flush()

    # Determine device: RTX 3050 CUDA or CPU fallback
    device = 'cuda'
    metrics_summary = {}

    # 3. Train Model 1: Rating Predictor (1 to 5 Stars)
    print("\n[3/5] Training Rating Predictor (XGBoost GPU Regressor)...")
    t0 = time.time()
    
    rating_model = xgb.XGBRegressor(
        n_estimators=300,
        learning_rate=0.08,
        max_depth=7,
        subsample=0.8,
        colsample_bytree=0.8,
        tree_method='hist',
        device=device,
        enable_categorical=True,
        random_state=42
    )
    rating_model.fit(
        X_train, y_r_train,
        eval_set=[(X_test, y_r_test)],
        verbose=False
    )
    y_r_pred = rating_model.predict(X_test)
    r_mae = mean_absolute_error(y_r_test, y_r_pred)
    r_rmse = np.sqrt(mean_squared_error(y_r_test, y_r_pred))
    r_r2 = r2_score(y_r_test, y_r_pred)
    
    print(f"      Rating Model Trained in {time.time() - t0:.2f}s!")
    print(f"      -> Test MAE:  {r_mae:.3f} stars")
    print(f"      -> Test RMSE: {r_rmse:.3f}")
    print(f"      -> Test R2:   {r_r2:.3f}")
    sys.stdout.flush()
    
    metrics_summary['rating_model'] = {'mae': round(float(r_mae), 4), 'rmse': round(float(r_rmse), 4), 'r2': round(float(r_r2), 4)}
    rating_model.save_model(os.path.join(MODELS_DIR, "rating_model.json"))

    # 4. Train Model 2: Purchase Intent Predictor (0 to 100%)
    print("\n[4/5] Training Purchase Intent Predictor (XGBoost GPU Regressor)...")
    t0 = time.time()
    
    intent_model = xgb.XGBRegressor(
        n_estimators=300,
        learning_rate=0.08,
        max_depth=7,
        subsample=0.8,
        colsample_bytree=0.8,
        tree_method='hist',
        device=device,
        enable_categorical=True,
        random_state=42
    )
    intent_model.fit(
        X_train, y_i_train,
        eval_set=[(X_test, y_i_test)],
        verbose=False
    )
    y_i_pred = intent_model.predict(X_test)
    i_mae = mean_absolute_error(y_i_test, y_i_pred)
    i_rmse = np.sqrt(mean_squared_error(y_i_test, y_i_pred))
    i_r2 = r2_score(y_i_test, y_i_pred)
    
    print(f"      Intent Model Trained in {time.time() - t0:.2f}s!")
    print(f"      -> Test MAE:  {i_mae:.2f}%")
    print(f"      -> Test RMSE: {i_rmse:.2f}")
    print(f"      -> Test R2:   {i_r2:.3f}")
    sys.stdout.flush()
    
    metrics_summary['purchase_intent_model'] = {'mae': round(float(i_mae), 4), 'rmse': round(float(i_rmse), 4), 'r2': round(float(r_r2), 4)}
    intent_model.save_model(os.path.join(MODELS_DIR, "purchase_intent_model.json"))

    # 5. Train Model 3: Price Perception Classifier
    print("\n[5/5] Training Price Perception Classifier (XGBoost GPU Classifier)...")
    t0 = time.time()
    
    num_classes = len(perception_categories)
    perception_model = xgb.XGBClassifier(
        n_estimators=200,
        learning_rate=0.08,
        max_depth=6,
        subsample=0.8,
        tree_method='hist',
        device=device,
        enable_categorical=True,
        random_state=42
    )
    perception_model.fit(X_train, y_p_train)
    y_p_pred = perception_model.predict(X_test)
    acc = accuracy_score(y_p_test, y_p_pred)
    
    print(f"      Perception Model Trained in {time.time() - t0:.2f}s!")
    print(f"      -> Test Accuracy: {acc * 100:.2f}%")
    sys.stdout.flush()
    
    metrics_summary['price_perception_model'] = {'accuracy': round(float(acc), 4)}
    perception_model.save_model(os.path.join(MODELS_DIR, "price_perception_model.json"))

    # 6. Save Metadata & Feature Importance Plot
    print("\n[*] Generating Feature Importance Chart & Metadata...")
    meta = {
        'num_features': NUM_FEATURES,
        'cat_features': CAT_FEATURES,
        'all_features': ALL_FEATURES,
        'cat_mappings': cat_mappings,
        'perception_categories': perception_categories,
        'metrics': metrics_summary,
        'trained_at': time.strftime('%Y-%m-%d %H:%M:%S')
    }
    with open(os.path.join(MODELS_DIR, "model_meta.json"), "w", encoding="utf-8") as fp:
        json.dump(meta, fp, indent=2)

    # Plot Top 20 Feature Importance
    importances = rating_model.feature_importances_
    sorted_idx = np.argsort(importances)[-20:]
    plt.figure(figsize=(10, 8))
    plt.barh(range(len(sorted_idx)), importances[sorted_idx], align='center', color='#D99A32')
    plt.yticks(range(len(sorted_idx)), [ALL_FEATURES[i] for i in sorted_idx])
    plt.title("Top 20 Factors Influencing Indian Consumer Product Ratings (AARU Stage 1)", fontsize=13, fontweight='bold')
    plt.xlabel("Feature Importance (F-Score)", fontsize=11)
    plt.tight_layout()
    plot_path = os.path.join(MODELS_DIR, "feature_importance.png")
    plt.savefig(plot_path, dpi=200)
    plt.close()
    print(f"      Feature importance chart saved to: {plot_path}")

    total_elapsed = time.time() - start_total
    print("\n" + "=" * 70)
    print("ALL STAGE 1 MODELS SUCCESSFULLY TRAINED & VALIDATED!")
    print(f"Total Pipeline Runtime: {total_elapsed / 60:.2f} minutes")
    print(f"Artifacts saved in: {MODELS_DIR}")
    print("=" * 70)
    sys.stdout.flush()

    # Trigger OS desktop popup notification
    popup_title = "AARU AI Engine - Training Complete!"
    popup_msg = (
        f"Stage 1 Quantitative Models Successfully Trained!\n\n"
        f"Training Dataset: 1,000,000 Samples (from 1.47 Crore Population)\n"
        f"Hardware: NVIDIA GeForce RTX 3050 GPU (CUDA)\n"
        f"Rating Model MAE: {r_mae:.3f} Stars\n"
        f"Purchase Intent MAE: {i_mae:.2f}%\n"
        f"Price Perception Accuracy: {acc * 100:.2f}%\n\n"
        f"All models saved and ready for market simulations!"
    )
    show_windows_popup(popup_title, popup_msg)

if __name__ == "__main__":
    main()
