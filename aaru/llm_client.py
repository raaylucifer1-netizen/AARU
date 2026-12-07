import os
import sys
import json
import urllib.request
import urllib.error
from typing import Optional, Dict, Any

def load_env_file():
    """Lightweight zero-dependency .env loader."""
    candidates = [
        os.path.join(os.getcwd(), ".env"),
        os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), ".env"),
    ]
    for env_path in candidates:
        if os.path.exists(env_path):
            try:
                with open(env_path, "r", encoding="utf-8") as f:
                    for line in f:
                        line = line.strip()
                        if line and not line.startswith("#") and "=" in line:
                            k, v = line.split("=", 1)
                            k = k.strip()
                            v = v.strip().strip("'").strip('"')
                            if k not in os.environ and v:
                                os.environ[k] = v
            except Exception:
                pass
            break

load_env_file()

class LLMClient:
    """
    Pluggable LLM Backend for AARU Qualitative Persona Agent.
    Supports Google Gemini, OpenAI, local Ollama (Llama 3 / Mistral), or offline fallback.
    Zero mandatory external dependencies (uses standard urllib).
    """
    def __init__(self):
        load_env_file()
        self.gemini_key = os.environ.get("GEMINI_API_KEY", "").strip()
        self.openai_key = os.environ.get("OPENAI_API_KEY", "").strip()
        self.ollama_host = os.environ.get("OLLAMA_HOST", "http://localhost:11434").strip()

    def is_available(self) -> bool:
        """Returns True if any live LLM backend is detected."""
        return bool(self.gemini_key or self.openai_key or self._check_ollama())

    def _check_ollama(self) -> bool:
        try:
            req = urllib.request.Request(f"{self.ollama_host}/api/tags", headers={"User-Agent": "AARU/1.0"})
            with urllib.request.urlopen(req, timeout=1.0) as resp:
                return resp.status == 200
        except Exception:
            return False

    def generate(self, system_prompt: str, user_prompt: str, temperature: float = 0.7) -> Optional[str]:
        """
        Routes the prompt to available LLM backend:
        1. Gemini (Default: gemini-3.5-flash with resilient fallback)
        2. OpenAI (if OPENAI_API_KEY is set)
        3. Ollama (if running locally)
        Returns None if no LLM is configured or request fails (triggers fallback).
        """
        # 1. Try Gemini (Prioritized per user directive)
        if self.gemini_key:
            candidate_models = ["gemini-2.5-flash", "gemini-flash-lite-latest"]
            for model in candidate_models:
                try:
                    url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent?key={self.gemini_key}"
                    payload = {
                        "systemInstruction": {"parts": [{"text": system_prompt}]},
                        "contents": [{"parts": [{"text": user_prompt}]}],
                        "generationConfig": {"temperature": temperature}
                    }
                    data = json.dumps(payload).encode("utf-8")
                    req = urllib.request.Request(url, data=data, headers={"Content-Type": "application/json"})
                    with urllib.request.urlopen(req, timeout=6.0) as resp:
                        res_json = json.loads(resp.read().decode("utf-8"))
                        return res_json["candidates"][0]["content"]["parts"][0]["text"].strip()
                except Exception as e:
                    continue

        # 2. Try OpenAI
        if self.openai_key:
            try:
                url = "https://api.openai.com/v1/chat/completions"
                payload = {
                    "model": os.environ.get("OPENAI_MODEL", "gpt-4o-mini"),
                    "messages": [
                        {"role": "system", "content": system_prompt},
                        {"role": "user", "content": user_prompt}
                    ],
                    "temperature": temperature
                }
                data = json.dumps(payload).encode("utf-8")
                req = urllib.request.Request(
                    url,
                    data=data,
                    headers={
                        "Content-Type": "application/json",
                        "Authorization": f"Bearer {self.openai_key}"
                    }
                )
                with urllib.request.urlopen(req, timeout=12.0) as resp:
                    res_json = json.loads(resp.read().decode("utf-8"))
                    return res_json["choices"][0]["message"]["content"].strip()
            except Exception as e:
                print(f"[!] OpenAI API call failed ({e}), falling back...")

        # 3. Try Local Ollama
        if self._check_ollama():
            try:
                url = f"{self.ollama_host}/api/generate"
                payload = {
                    "model": os.environ.get("OLLAMA_MODEL", "llama3"),
                    "system": system_prompt,
                    "prompt": user_prompt,
                    "stream": False,
                    "options": {"temperature": temperature}
                }
                data = json.dumps(payload).encode("utf-8")
                req = urllib.request.Request(url, data=data, headers={"Content-Type": "application/json"})
                with urllib.request.urlopen(req, timeout=12.0) as resp:
                    res_json = json.loads(resp.read().decode("utf-8"))
                    return res_json["response"].strip()
            except Exception as e:
                print(f"[!] Ollama call failed ({e}), falling back...")

        return None

