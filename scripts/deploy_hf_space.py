"""Deploy AARU FastAPI + PyTorch Two-Tower + 1.47Cr Parquet backend to Hugging Face Spaces (Docker SDK)."""

import os
import shutil
import sys
import tempfile
from pathlib import Path

from huggingface_hub import HfApi, get_token

ROOT_DIR = Path(__file__).resolve().parent.parent


def load_env_dicts() -> dict[str, str]:
    merged: dict[str, str] = {}
    for env_path in (ROOT_DIR / ".env", ROOT_DIR / "backend" / ".env", ROOT_DIR / "backend" / ".env.local"):
        if not env_path.is_file():
            continue
        for raw in env_path.read_text(encoding="utf-8").splitlines():
            t = raw.strip()
            if not t or t.startswith("#") or "=" not in t:
                continue
            k, v = t.split("=", 1)
            merged[k.strip()] = v.strip().strip('"').strip("'")
    return merged


def main() -> int:
    token = os.environ.get("HF_TOKEN", "").strip() or get_token()
    if not token:
        print("ERROR: Not logged in to Hugging Face. Run: d:\\AARU\\.venv\\Scripts\\python.exe -m huggingface_hub.commands.huggingface_cli login")
        return 1

    space_name = os.environ.get("HF_SPACE_NAME", "aaru-ai-engine").strip()
    api = HfApi(token=token)
    who = api.whoami()
    username = who["name"]
    repo_id = f"{username}/{space_name}"
    print(f"Authenticated as Hugging Face user: {username}")
    print(f"Target Space: https://huggingface.co/spaces/{repo_id}")

    api.create_repo(
        repo_id=repo_id,
        repo_type="space",
        space_sdk="docker",
        private=False,
        exist_ok=True,
    )

    env_vals = load_env_dicts()
    secret_keys = [
        "INTERNAL_API_SECRET",
        "SUPABASE_URL",
        "SUPABASE_ANON_KEY",
        "SUPABASE_SERVICE_ROLE_KEY",
        "GEMINI_API_KEY",
    ]
    for key in secret_keys:
        val = env_vals.get(key, "").strip()
        if val:
            api.add_space_secret(repo_id=repo_id, key=key, value=val)
            print(f"Configured Space secret: {key}")

    api.add_space_variable(
        repo_id=repo_id,
        key="FRONTEND_URL",
        value="https://aaru-studio.vercel.app,https://aaru-india.vercel.app,http://localhost:3000",
    )
    api.add_space_variable(repo_id=repo_id, key="ENVIRONMENT", value="production")

    with tempfile.TemporaryDirectory(prefix="aaru_hf_stage_") as tmp:
        stage = Path(tmp)
        shutil.copy2(ROOT_DIR / "backend" / "HF_SPACE_README.md", stage / "README.md")
        shutil.copy2(ROOT_DIR / "backend" / "Dockerfile", stage / "Dockerfile")
        shutil.copytree(ROOT_DIR / "aaru", stage / "aaru", ignore=shutil.ignore_patterns("__pycache__", "*.pyc"))
        shutil.copytree(ROOT_DIR / "models", stage / "models", ignore=shutil.ignore_patterns("__pycache__"))
        shutil.copytree(ROOT_DIR / "data", stage / "data", ignore=shutil.ignore_patterns("__pycache__", "replay_buffer"))
        shutil.copytree(
            ROOT_DIR / "backend",
            stage / "backend",
            ignore=shutil.ignore_patterns("__pycache__", "*.pyc", ".env", ".env.*", "HF_SPACE_README.md"),
        )
        print("Uploading backend + Two-Tower models + 98 Parquet shards to Hugging Face Space...")
        api.upload_folder(
            folder_path=str(stage),
            repo_id=repo_id,
            repo_type="space",
            commit_message="Deploy AARU FastAPI Two-Tower + 1.47Cr DuckDB AI Engine",
        )

    space_host = f"https://{username.lower()}-{space_name.lower()}.hf.space"
    print(f"DONE! Space URL: {space_host}")
    print(f"Monitor build: https://huggingface.co/spaces/{repo_id}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
