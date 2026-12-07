import sys
import numpy as np
import pandas as pd
import xgboost as xgb

print("Testing XGBoost device...")
X = pd.DataFrame({'a': [1, 2, 3, 4, 5], 'b': ['x', 'y', 'x', 'y', 'x']})
X['b'] = X['b'].astype('category')
y = np.array([1.0, 2.0, 3.0, 4.0, 5.0])

for dev in ['cuda', 'cpu']:
    try:
        model = xgb.XGBRegressor(n_estimators=10, tree_method='hist', device=dev, enable_categorical=True)
        model.fit(X, y)
        pred = model.predict(X)
        print(f"Device '{dev}' SUCCESS! Predictions: {pred[:2]}")
        break
    except Exception as e:
        print(f"Device '{dev}' not available: {e}")

sys.stdout.flush()
