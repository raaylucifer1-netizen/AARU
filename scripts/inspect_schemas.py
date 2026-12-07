import duckdb

con = duckdb.connect()

count_part = con.execute("SELECT count(*) FROM read_csv_auto('C:/Users/lenovo/Downloads/Personas_2cr/Extracted_CSV/part_000.csv')").fetchone()[0]
print(f"part_000.csv: {count_part:,} rows")

count_persona_part = con.execute("SELECT count(*) FROM read_csv_auto('C:/Users/lenovo/Downloads/Personas_2cr/Extracted_CSV/personas_part_0000.csv')").fetchone()[0]
print(f"personas_part_0000.csv: {count_persona_part:,} rows")

# Check schema differences
cols_part = set(con.execute("SELECT * FROM read_csv_auto('C:/Users/lenovo/Downloads/Personas_2cr/Extracted_CSV/part_000.csv') LIMIT 0").df().columns)
cols_persona = set(con.execute("SELECT * FROM read_csv_auto('C:/Users/lenovo/Downloads/Personas_2cr/Extracted_CSV/personas_part_0000.csv') LIMIT 0").df().columns)

common = cols_part.intersection(cols_persona)
only_part = cols_part - cols_persona
only_persona = cols_persona - cols_part

print(f"\nCommon columns: {len(common)}")
print(f"Only in part_000.csv ({len(only_part)}): {sorted(list(only_part))}")
print(f"Only in personas_part_*.csv ({len(only_persona)}): {sorted(list(only_persona))}")
