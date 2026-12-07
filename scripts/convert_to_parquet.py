import os
import sys
import glob
import time
import duckdb
from tqdm import tqdm

RAW_CSV_DIR = r"C:\Users\lenovo\Downloads\Personas_2cr\Extracted_CSV"
PARQUET_DIR = r"D:\AARU\data\parquet"
DB_PATH = r"D:\AARU\data\aaru_personas.duckdb"

def main():
    os.makedirs(PARQUET_DIR, exist_ok=True)
    os.makedirs(os.path.dirname(DB_PATH), exist_ok=True)
    
    csv_files = sorted(glob.glob(os.path.join(RAW_CSV_DIR, "*.csv")))
    print(f"[*] Found {len(csv_files)} CSV files in {RAW_CSV_DIR}")
    
    total_raw_bytes = sum(os.path.getsize(f) for f in csv_files)
    print(f"[*] Total uncompressed CSV size: {total_raw_bytes / (1024**3):.2f} GB")
    
    con = duckdb.connect()
    # Configure duckdb to use all 10 cores / 16 threads
    con.execute("SET threads TO 16;")
    con.execute("SET preserve_insertion_order TO false;")
    
    total_rows = 0
    start_total_time = time.time()
    
    converted_files = []
    
    for csv_file in tqdm(csv_files, desc="Converting to Parquet"):
        base_name = os.path.splitext(os.path.basename(csv_file))[0]
        parquet_file = os.path.join(PARQUET_DIR, f"{base_name}.parquet")
        
        src_path = csv_file.replace("\\", "/")
        dst_path = parquet_file.replace("\\", "/")
        
        # If already exists and size > 0, skip for idempotency/resumability
        if os.path.exists(parquet_file) and os.path.getsize(parquet_file) > 1000:
            count = con.execute(f"SELECT count(*) FROM read_parquet('{dst_path}')").fetchone()[0]
            total_rows += count
            converted_files.append(parquet_file)
            continue
            
        try:
            con.execute(f"""
                COPY (
                    SELECT * FROM read_csv('{src_path}', header=True, auto_detect=True)
                ) TO '{dst_path}' (FORMAT PARQUET, COMPRESSION ZSTD, ROW_GROUP_SIZE 100000);
            """)
            
            count = con.execute(f"SELECT count(*) FROM read_parquet('{dst_path}')").fetchone()[0]
            total_rows += count
            converted_files.append(parquet_file)
        except Exception as e:
            print(f"\n[!] Error converting {csv_file}: {e}")
            raise e

    elapsed = time.time() - start_total_time
    total_parquet_bytes = sum(os.path.getsize(f) for f in converted_files)
    
    print("\n" + "=" * 60)
    print("[*] CONVERSION COMPLETE!")
    print(f"[*] Total Rows Processed:   {total_rows:,}")
    print(f"[*] Total Converted Files:  {len(converted_files)}")
    print(f"[*] Raw CSV Size:           {total_raw_bytes / (1024**3):.2f} GB")
    print(f"[*] Compressed Parquet Size:{total_parquet_bytes / (1024**3):.2f} GB")
    print(f"[*] Space Saved:            {(1 - total_parquet_bytes / total_raw_bytes) * 100:.1f}%")
    print(f"[*] Total Time Taken:       {elapsed / 60:.2f} minutes")
    print("=" * 60)
    
    # Create unified DuckDB table/view
    print(f"[*] Registering unified view in DuckDB: {DB_PATH}")
    db_con = duckdb.connect(DB_PATH)
    parquet_glob = os.path.join(PARQUET_DIR, "*.parquet").replace("\\", "/")
    db_con.execute(f"""
        CREATE OR REPLACE VIEW personas AS 
        SELECT * FROM read_parquet('{parquet_glob}');
    """)
    verified_count = db_con.execute("SELECT count(*) FROM personas").fetchone()[0]
    print(f"[*] Verified DuckDB view count: {verified_count:,} personas ready for instant querying!")
    db_con.close()

if __name__ == "__main__":
    main()
