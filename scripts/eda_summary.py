import duckdb
import time

con = duckdb.connect()
path = "D:/AARU/data/parquet/personas_part_*.parquet"

start = time.time()

print("=" * 60)
print("AARU 1.5+ CRORE PERSONA DATASET AUDIT & EDA")
print("=" * 60)

total_rows = con.execute(f"SELECT count(*) FROM read_parquet('{path}')").fetchone()[0]
print(f"Total Records: {total_rows:,}")

states_count = con.execute(f"SELECT count(DISTINCT state) FROM read_parquet('{path}')").fetchone()[0]
cities_count = con.execute(f"SELECT count(DISTINCT city) FROM read_parquet('{path}')").fetchone()[0]
cat_count = con.execute(f"SELECT count(DISTINCT test_product_category) FROM read_parquet('{path}')").fetchone()[0]
age_stats = con.execute(f"SELECT min(age), max(age), round(avg(age), 1) FROM read_parquet('{path}')").fetchone()
income_stats = con.execute(f"SELECT min(income_inr), max(income_inr), round(avg(income_inr), 0) FROM read_parquet('{path}')").fetchone()
price_stats = con.execute(f"SELECT min(test_product_price_inr), max(test_product_price_inr), round(avg(test_product_price_inr), 0) FROM read_parquet('{path}')").fetchone()

print(f"\n[DEMOGRAPHICS]")
print(f"  Unique States & UTs: {states_count}")
print(f"  Unique Cities:       {cities_count}")
print(f"  Age Range:           {age_stats[0]} to {age_stats[1]} years (Average: {age_stats[2]})")
print(f"  Income Range:        INR {income_stats[0]:,} to INR {income_stats[1]:,} (Average: INR {income_stats[2]:,})")

print(f"\n[PRODUCT TESTS]")
print(f"  Categories Tested:   {cat_count}")
print(f"  Test Price Range:    INR {price_stats[0]:,} to INR {price_stats[1]:,} (Average: INR {price_stats[2]:,})")

print(f"\n[RATINGS DISTRIBUTION]")
ratings = con.execute(f"SELECT rating_given, count(*), round(count(*) * 100.0 / {total_rows}, 1) FROM read_parquet('{path}') GROUP BY rating_given ORDER BY rating_given").fetchall()
for r, cnt, pct in ratings:
    print(f"  {r} Star: {cnt:,} ({pct}%)")

print(f"\n[NPS SEGMENTS]")
nps = con.execute(f"SELECT nps_segment, count(*), round(count(*) * 100.0 / {total_rows}, 1) FROM read_parquet('{path}') GROUP BY nps_segment ORDER BY count(*) DESC").fetchall()
for seg, cnt, pct in nps:
    print(f"  {seg}: {cnt:,} ({pct}%)")

print(f"\n[SENTIMENT BREAKDOWN]")
sent = con.execute(f"SELECT review_sentiment, count(*), round(count(*) * 100.0 / {total_rows}, 1) FROM read_parquet('{path}') GROUP BY review_sentiment ORDER BY count(*) DESC").fetchall()
for s, cnt, pct in sent:
    print(f"  {s}: {cnt:,} ({pct}%)")

elapsed = time.time() - start
print("\n" + "=" * 60)
print(f"Audit completed in {elapsed:.2f} seconds!")
print("=" * 60)
