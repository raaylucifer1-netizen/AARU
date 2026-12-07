from setuptools import setup, find_packages

setup(
    name="aaru-india",
    version="1.0.0",
    description="Dual-Stage AI Market Predictor across 14.7 Million Indian Consumer Personas",
    author="AARU AI Research Team",
    packages=find_packages(),
    python_requires=">=3.10",
    install_requires=[
        "xgboost>=2.0.0",
        "duckdb>=0.9.0",
        "pandas>=2.0.0",
        "numpy>=1.24.0",
        "scikit-learn>=1.3.0",
        "psutil>=5.9.0"
    ],
    entry_points={
        "console_scripts": [
            "aaru = aaru.cli:main",
        ],
    },
)
