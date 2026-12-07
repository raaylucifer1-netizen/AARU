import duckdb

con = duckdb.connect()
df = con.execute("SELECT * FROM read_parquet('D:/AARU/data/parquet/personas_part_0000.parquet') LIMIT 5").df()
print(f"Total columns: {len(df.columns)}")
for c in df.columns:
    print(f"  {c}: {df[c].dtype} (Sample: {df[c].iloc[0]})")
