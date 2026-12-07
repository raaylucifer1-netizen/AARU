import os
import sys
if hasattr(sys.stdout, 'reconfigure'):
    sys.stdout.reconfigure(encoding='utf-8')
import time
import json
import duckdb
import numpy as np
import pandas as pd
import xgboost as xgb
from sklearn.metrics import (
    mean_absolute_error, mean_squared_error, r2_score,
    accuracy_score, f1_score, precision_score, recall_score,
    confusion_matrix, cohen_kappa_score
)

MODELS_DIR = r"D:\AARU\models"
PARQUET_DIR = r"D:\AARU\data\parquet"
RESULTS_DIR = r"D:\AARU\results"
os.makedirs(RESULTS_DIR, exist_ok=True)
TEST_SAMPLE_SIZE = 200_000

def load_models_and_meta():
    with open(os.path.join(MODELS_DIR, "model_meta.json"), "r") as f:
        meta = json.load(f)
        
    rating_model = xgb.XGBRegressor()
    rating_model.load_model(os.path.join(MODELS_DIR, "rating_model.json"))
    
    intent_model = xgb.XGBRegressor()
    intent_model.load_model(os.path.join(MODELS_DIR, "purchase_intent_model.json"))
    
    nps_model = xgb.XGBRegressor()
    nps_model.load_model(os.path.join(MODELS_DIR, "nps_model.json"))
    
    perception_model = xgb.XGBClassifier()
    perception_model.load_model(os.path.join(MODELS_DIR, "price_perception_model.json"))
    
    return meta, rating_model, intent_model, nps_model, perception_model

def run_ground_truth_evaluation():
    print("="*70)
    print("STAGE 1 MODEL QUALITY EVALUATION (HELD-OUT GROUND TRUTH BENCHMARK)")
    print(f"Sample: {TEST_SAMPLE_SIZE:,} held-out records with ground-truth labels")
    print("="*70)
    sys.stdout.flush()
    
    meta, rating_model, intent_model, nps_model, perception_model = load_models_and_meta()
    
    # Extract held-out test sample from distinct partition
    con = duckdb.connect()
    t0 = time.time()
    query = f"""
        SELECT 
            {', '.join(meta['all_features'])},
            rating_given,
            purchase_intent_pct,
            nps_score,
            nps_segment,
            price_perception
        FROM '{PARQUET_DIR}/personas_part_012*.parquet'
        LIMIT {TEST_SAMPLE_SIZE}
    """
    df = con.execute(query).df()
    print(f"[*] Loaded {len(df):,} held-out evaluation records in {time.time() - t0:.2f}s")
    sys.stdout.flush()
    
    # Preprocess
    for col in meta['cat_features']:
        df[col] = pd.Categorical(df[col].astype(str), categories=meta['cat_mappings'][col])
    for col in meta['num_features']:
        df[col] = pd.to_numeric(df[col], errors='coerce').fillna(0)
        
    X = df[meta['all_features']]
    y_r_true = df['rating_given'].values.astype(np.float32)
    y_i_true = df['purchase_intent_pct'].values.astype(np.float32)
    y_n_true = df['nps_score'].values.astype(np.float32)
    
    # Ground-truth perception mapping
    perception_categories = meta['perception_categories'] # ['Fair', 'Great Value', 'Too Expensive']
    perc_map = {name: i for i, name in enumerate(perception_categories)}
    y_p_true = df['price_perception'].map(perc_map).fillna(0).astype(int).values
    
    # Model Predictions
    print("[*] Running inference on held-out dataset...")
    t_inf0 = time.time()
    r_pred = rating_model.predict(X)
    i_pred = intent_model.predict(X)
    n_pred = nps_model.predict(X)
    p_pred = perception_model.predict(X)
    print(f"[*] Inference finished in {time.time() - t_inf0:.2f}s")
    sys.stdout.flush()
    
    # 1. Rating Quality Metrics (Section 12.1)
    r_mae = mean_absolute_error(y_r_true, r_pred)
    r_rmse = np.sqrt(mean_squared_error(y_r_true, r_pred))
    r_r2 = r2_score(y_r_true, r_pred)
    
    r_true_discrete = np.clip(np.round(y_r_true).astype(int), 1, 5)
    r_pred_discrete = np.clip(np.round(r_pred).astype(int), 1, 5)
    
    r_acc = accuracy_score(r_true_discrete, r_pred_discrete)
    r_macro_f1 = f1_score(r_true_discrete, r_pred_discrete, average='macro')
    r_cm = confusion_matrix(r_true_discrete, r_pred_discrete, labels=[1, 2, 3, 4, 5]).tolist()
    r_qwk = cohen_kappa_score(r_true_discrete, r_pred_discrete, weights='quadratic')
    
    # 2. Purchase Intent Quality Metrics (Section 12.2)
    i_mae = mean_absolute_error(y_i_true, i_pred)
    i_rmse = np.sqrt(mean_squared_error(y_i_true, i_pred))
    i_r2 = r2_score(y_i_true, i_pred)
    
    # Calibration Curve (Deciles)
    deciles = pd.qcut(i_pred, q=10, labels=False, duplicates='drop')
    calibration = []
    for d in range(10):
        mask = deciles == d
        if np.any(mask):
            calibration.append({
                "decile": d + 1,
                "mean_predicted_intent": round(float(np.mean(i_pred[mask])), 2),
                "mean_actual_intent": round(float(np.mean(y_i_true[mask])), 2),
                "sample_count": int(np.sum(mask))
            })

    # 3. NPS Prediction Quality Metrics (Section 12.3)
    n_mae = mean_absolute_error(y_n_true, n_pred)
    n_rmse = np.sqrt(mean_squared_error(y_n_true, n_pred))
    n_r2 = r2_score(y_n_true, n_pred)
    
    # Group classification: Promoter (9-10), Passive (7-8), Detractor (0-6)
    def to_nps_class(score):
        if score >= 8.5:
            return 2 # Promoter
        elif score >= 6.5:
            return 1 # Passive
        else:
            return 0 # Detractor
            
    nps_true_class = np.array([to_nps_class(s) for s in y_n_true])
    nps_pred_class = np.array([to_nps_class(s) for s in n_pred])
    
    nps_acc = accuracy_score(nps_true_class, nps_pred_class)
    nps_macro_f1 = f1_score(nps_true_class, nps_pred_class, average='macro')
    nps_cm = confusion_matrix(nps_true_class, nps_pred_class, labels=[0, 1, 2]).tolist()
    
    actual_promoters_pct = float(np.sum(nps_true_class == 2) / len(nps_true_class) * 100)
    actual_detractors_pct = float(np.sum(nps_true_class == 0) / len(nps_true_class) * 100)
    actual_nps = actual_promoters_pct - actual_detractors_pct
    
    pred_promoters_pct = float(np.sum(nps_pred_class == 2) / len(nps_pred_class) * 100)
    pred_detractors_pct = float(np.sum(nps_pred_class == 0) / len(nps_pred_class) * 100)
    pred_nps = pred_promoters_pct - pred_detractors_pct

    # 4. Price Perception Quality Metrics (Section 12.4)
    p_acc = accuracy_score(y_p_true, p_pred)
    p_macro_f1 = f1_score(y_p_true, p_pred, average='macro')
    p_cm = confusion_matrix(y_p_true, p_pred, labels=[0, 1, 2]).tolist()
    
    class_metrics = {}
    for i, cat in enumerate(perception_categories):
        y_t_bin = (y_p_true == i).astype(int)
        y_p_bin = (p_pred == i).astype(int)
        class_metrics[cat] = {
            "precision": round(float(precision_score(y_t_bin, y_p_bin, zero_division=0)), 3),
            "recall": round(float(recall_score(y_t_bin, y_p_bin, zero_division=0)), 3),
            "f1": round(float(f1_score(y_t_bin, y_p_bin, zero_division=0)), 3)
        }

    # 5. Segment-Level Model Quality (Section 12.5)
    print("[*] Calculating segment-level model error breakdown...")
    sys.stdout.flush()
    segment_errors = {}
    
    # Age Groups
    ages = df['age'].values
    age_groups = {
        "18-24": (ages >= 18) & (ages <= 24),
        "25-34": (ages >= 25) & (ages <= 34),
        "35-44": (ages >= 35) & (ages <= 44),
        "45-55": (ages >= 45) & (ages <= 55),
        "Above 55": (ages > 55)
    }
    segment_errors["age_groups"] = []
    for ag, mask in age_groups.items():
        if np.any(mask):
            segment_errors["age_groups"].append({
                "segment": ag,
                "sample_size": int(np.sum(mask)),
                "rating_mae": round(float(mean_absolute_error(y_r_true[mask], r_pred[mask])), 3),
                "intent_mae": round(float(mean_absolute_error(y_i_true[mask], i_pred[mask])), 2),
                "price_perception_acc": round(float(accuracy_score(y_p_true[mask], p_pred[mask])), 3)
            })

    # Income Groups
    incomes = df['income_inr'].values
    inc_groups = {
        "< 3 LPA": incomes < 300000,
        "3-6 LPA": (incomes >= 300000) & (incomes < 600000),
        "6-12 LPA": (incomes >= 600000) & (incomes < 1200000),
        "12-25 LPA": (incomes >= 1200000) & (incomes < 2500000),
        "> 25 LPA": incomes >= 2500000
    }
    segment_errors["income_groups"] = []
    for ig, mask in inc_groups.items():
        if np.any(mask):
            segment_errors["income_groups"].append({
                "segment": ig,
                "sample_size": int(np.sum(mask)),
                "rating_mae": round(float(mean_absolute_error(y_r_true[mask], r_pred[mask])), 3),
                "intent_mae": round(float(mean_absolute_error(y_i_true[mask], i_pred[mask])), 2),
                "price_perception_acc": round(float(accuracy_score(y_p_true[mask], p_pred[mask])), 3)
            })

    # Top States
    segment_errors["top_states"] = []
    top_states = df['state'].value_counts().head(5).index.tolist()
    for st in top_states:
        mask = df['state'].values == st
        segment_errors["top_states"].append({
            "segment": st,
            "sample_size": int(np.sum(mask)),
            "rating_mae": round(float(mean_absolute_error(y_r_true[mask], r_pred[mask])), 3),
            "intent_mae": round(float(mean_absolute_error(y_i_true[mask], i_pred[mask])), 2),
            "price_perception_acc": round(float(accuracy_score(y_p_true[mask], p_pred[mask])), 3)
        })

    # Gender
    segment_errors["gender"] = []
    for g in df['gender'].unique():
        mask = df['gender'].values == g
        segment_errors["gender"].append({
            "segment": str(g),
            "sample_size": int(np.sum(mask)),
            "rating_mae": round(float(mean_absolute_error(y_r_true[mask], r_pred[mask])), 3),
            "intent_mae": round(float(mean_absolute_error(y_i_true[mask], i_pred[mask])), 2),
            "price_perception_acc": round(float(accuracy_score(y_p_true[mask], p_pred[mask])), 3)
        })

    # Spending / Lifestyle
    segment_errors["lifestyle_spending"] = []
    for ls in df['lifestyle'].unique():
        mask = df['lifestyle'].values == ls
        segment_errors["lifestyle_spending"].append({
            "segment": str(ls),
            "sample_size": int(np.sum(mask)),
            "rating_mae": round(float(mean_absolute_error(y_r_true[mask], r_pred[mask])), 3),
            "intent_mae": round(float(mean_absolute_error(y_i_true[mask], i_pred[mask])), 2),
            "price_perception_acc": round(float(accuracy_score(y_p_true[mask], p_pred[mask])), 3)
        })

    # Brand Loyalty
    loyalty = df['brand_loyalty'].values
    loyalty_groups = {
        "Low (<= 0.35)": loyalty <= 0.35,
        "Medium (0.35-0.70)": (loyalty > 0.35) & (loyalty <= 0.70),
        "High (> 0.70)": loyalty > 0.70
    }
    segment_errors["brand_loyalty"] = []
    for lg, mask in loyalty_groups.items():
        if np.any(mask):
            segment_errors["brand_loyalty"].append({
                "segment": lg,
                "sample_size": int(np.sum(mask)),
                "rating_mae": round(float(mean_absolute_error(y_r_true[mask], r_pred[mask])), 3),
                "intent_mae": round(float(mean_absolute_error(y_i_true[mask], i_pred[mask])), 2),
                "price_perception_acc": round(float(accuracy_score(y_p_true[mask], p_pred[mask])), 3)
            })

    output_report = {
        "evaluation_scope": {
            "test_sample_size": TEST_SAMPLE_SIZE,
            "held_out_partition": "personas_part_012*.parquet",
            "eval_timestamp": time.strftime("%Y-%m-%d %H:%M:%S")
        },
        "rating_prediction_quality": {
            "mae": round(float(r_mae), 4),
            "rmse": round(float(r_rmse), 4),
            "r2": round(float(r_r2), 4),
            "discrete_star_accuracy": round(float(r_acc), 4),
            "discrete_star_macro_f1": round(float(r_macro_f1), 4),
            "quadratic_weighted_kappa": round(float(r_qwk), 4),
            "confusion_matrix_1_to_5_stars": r_cm
        },
        "purchase_intent_quality": {
            "mae": round(float(i_mae), 4),
            "rmse": round(float(i_rmse), 4),
            "r2": round(float(i_r2), 4),
            "calibration_curve_deciles": calibration
        },
        "nps_prediction_quality": {
            "recommendation_score_mae": round(float(n_mae), 4),
            "recommendation_score_rmse": round(float(n_rmse), 4),
            "recommendation_score_r2": round(float(n_r2), 4),
            "classification_accuracy": round(float(nps_acc), 4),
            "classification_macro_f1": round(float(nps_macro_f1), 4),
            "classification_confusion_matrix_detractor_passive_promoter": nps_cm,
            "actual_nps": round(actual_nps, 2),
            "predicted_nps": round(pred_nps, 2),
            "nps_error_delta": round(pred_nps - actual_nps, 2)
        },
        "price_perception_quality": {
            "accuracy": round(float(p_acc), 4),
            "macro_f1": round(float(p_macro_f1), 4),
            "class_metrics": class_metrics,
            "confusion_matrix_fair_greatvalue_tooexpensive": p_cm
        },
        "segment_level_model_errors": segment_errors
    }
    
    out_file = os.path.join(RESULTS_DIR, "stage1_quality_evaluation.json")
    with open(out_file, "w") as f:
        json.dump(output_report, f, indent=2)
        
    print(f"\n[OK] Model Quality Evaluation successfully saved to: {out_file}")
    sys.stdout.flush()

if __name__ == "__main__":
    run_ground_truth_evaluation()
