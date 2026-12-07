import os
import sys
import time
import json
import duckdb
import numpy as np
import pandas as pd
import xgboost as xgb
from sklearn.model_selection import train_test_split
from sklearn.metrics import mean_squared_error, mean_absolute_error, r2_score

PARQUET_PATH = "D:/AARU/data/parquet/personas_part_*.parquet"
MODELS_DIR = r"D:\AARU\models"
SAMPLE_SIZE = 1_000_000

with open(os.path.join(MODELS_DIR, "model_meta.json"), "r") as f:
    meta = json.load(f)

ALL_FEATURES = meta['all_features']
CAT_FEATURES = meta['cat_features']
NUM_FEATURES = meta['num_features']
cat_mappings = meta['cat_mappings']

print("Training NPS Recommendation Score (0-10) Predictor on NVIDIA GPU...")
con = duckdb.connect()
query = f"""
    SELECT 
        {', '.join(ALL_FEATURES)},
        nps_score
    FROM read_parquet('{PARQUET_PATH}')
    USING SAMPLE {SAMPLE_SIZE} (reservoir)
"""
df = con.execute(query).df()

for col in CAT_FEATURES:
    categories = cat_mappings[col]
    df[col] = pd.Categorical(df[col].astype(str).fillna("Unknown"), categories=categories)
    
for col in NUM_FEATURES:
    df[col] = pd.to_numeric(df[col], errors='coerce').fillna(0)

X = df[ALL_FEATURES]
y_nps = df['nps_score'].values.astype(np.float32)

X_train, X_test, y_train, y_test = train_test_split(X, y_nps, test_size=0.20, random_state=42)

device = 'cuda'
nps_model = xgb.XGBRegressor(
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
t0 = time.time()
nps_model.fit(X_train, y_train, eval_set=[(X_test, y_test)], verbose=False)
y_pred = nps_model.predict(X_test)

mae = mean_absolute_error(y_test, y_pred)
rmse = np.sqrt(mean_squared_error(y_test, y_pred))
r2 = r2_score(y_test, y_pred)

print(f"NPS Model Trained in {time.time() - t0:.2f}s!")
print(f"Test MAE:  {mae:.3f} points")
print(f"Test RMSE: {rmse:.3f}")
print(f"Test R2:   {r2:.3f}")

nps_model.save_model(os.path.join(MODELS_DIR, "nps_model.json"))
meta['metrics']['nps_model'] = {'mae': round(float(mae), 4), 'rmse': round(float(rmse), 4), 'r2': round(float(r2), 4)}
with open(os.path.join(MODELS_DIR, "model_meta.json"), "w") as f:
    json.dump(meta, f, indent=2)

print("[✓] Saved nps_model.json and updated model_meta.json")
