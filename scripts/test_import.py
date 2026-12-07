import sys
print("Python starting...")
sys.stdout.flush()

try:
    import xgboost as xgb
    print("XGBoost imported:", xgb.__version__)
except Exception as e:
    print("XGBoost error:", e)

sys.stdout.flush()
