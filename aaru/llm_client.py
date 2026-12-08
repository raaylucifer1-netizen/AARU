import json
import os
import urllib.error
import urllib.request
from typing import Any, Dict, List, Optional

DEFAULT_GEMINI_MODELS = ["gemini-3.5-flash", "gemini-3.5-flash-lite", "gemini-3.8-flash"]


def load_env_file() -> None:
    """Lightweight zero-dependency .env loader across repo root and backend/."""
    root_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    candidates = [
        os.path.join(os.getcwd(), ".env"),
        os.path.join(os.getcwd(), ".env.local"),
        os.path.join(root_dir, ".env"),
        os.path.join(root_dir, "backend", ".env"),
        os.path.join(root_dir, "backend", ".env.local"),
    ]
    for env_path in candidates:
        if not os.path.exists(env_path):
            continue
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


load_env_file()


class LLMClient:
    """
    Pluggable LLM Backend for AARU Qualitative Persona Agent & Focus Groups.
    Routes through Google Gemini 3.5 Flash / Flash-Lite, OpenAI, or local Ollama.
    """

    def __init__(self):
        load_env_file()
        self.gemini_key = os.environ.get("GEMINI_API_KEY", "").strip()
        self.openai_key = os.environ.get("OPENAI_API_KEY", "").strip()
        self.ollama_host = os.environ.get("OLLAMA_HOST", "http://localhost:11434").strip()

    def is_available(self) -> bool:
        """Returns True if any live LLM backend is configured."""
        return bool(self.gemini_key or self.openai_key or self._check_ollama())

    def _check_ollama(self) -> bool:
        try:
            req = urllib.request.Request(f"{self.ollama_host}/api/tags", headers={"User-Agent": "AARU/1.0"})
            with urllib.request.urlopen(req, timeout=1.0) as resp:
                return resp.status == 200
        except Exception:
            return False

    def generate(
        self,
        system_prompt: str,
        user_prompt: str,
        temperature: float = 0.7,
        history: Optional[List[Dict[str, str]]] = None,
        models: Optional[List[str]] = None,
        timeout_sec: float = 15.0,
    ) -> Optional[str]:
        """
        Routes the prompt (and optional conversation history) to Gemini 3.x, OpenAI, or Ollama.
        Returns None only if all backends are unavailable or fail.
        """
        if self.gemini_key:
            contents: List[Dict[str, Any]] = []
            for turn in (history or [])[-8:]:
                role = "model" if str(turn.get("role", "")).lower() in ("assistant", "model") else "user"
                txt = str(turn.get("content", "")).strip()
                if txt:
                    contents.append({"role": role, "parts": [{"text": txt}]})
            contents.append({"role": "user", "parts": [{"text": user_prompt}]})

            for model in (models or DEFAULT_GEMINI_MODELS):
                try:
                    url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent?key={self.gemini_key}"
                    payload = {
                        "systemInstruction": {"parts": [{"text": system_prompt}]},
                        "contents": contents,
                        "generationConfig": {"temperature": temperature},
                    }
                    data = json.dumps(payload).encode("utf-8")
                    req = urllib.request.Request(url, data=data, headers={"Content-Type": "application/json"})
                    with urllib.request.urlopen(req, timeout=timeout_sec) as resp:
                        res_json = json.loads(resp.read().decode("utf-8"))
                        cands = res_json.get("candidates") or []
                        if cands:
                            parts = (cands[0].get("content") or {}).get("parts") or []
                            text = "".join(str(p.get("text", "")) for p in parts).strip()
                            if text:
                                return text
                except Exception:
                    continue

        if self.openai_key:
            try:
                url = "https://api.openai.com/v1/chat/completions"
                messages: List[Dict[str, str]] = [{"role": "system", "content": system_prompt}]
                for turn in (history or [])[-8:]:
                    r = "assistant" if str(turn.get("role", "")).lower() in ("assistant", "model") else "user"
                    t = str(turn.get("content", "")).strip()
                    if t:
                        messages.append({"role": r, "content": t})
                messages.append({"role": "user", "content": user_prompt})
                payload = {
                    "model": os.environ.get("OPENAI_MODEL", "gpt-4o-mini"),
                    "messages": messages,
                    "temperature": temperature,
                }
                data = json.dumps(payload).encode("utf-8")
                req = urllib.request.Request(
                    url,
                    data=data,
                    headers={
                        "Content-Type": "application/json",
                        "Authorization": f"Bearer {self.openai_key}",
                    },
                )
                with urllib.request.urlopen(req, timeout=timeout_sec) as resp:
                    res_json = json.loads(resp.read().decode("utf-8"))
                    return res_json["choices"][0]["message"]["content"].strip()
            except Exception:
                pass

        if self._check_ollama():
            try:
                url = f"{self.ollama_host}/api/generate"
                payload = {
                    "model": os.environ.get("OLLAMA_MODEL", "llama3"),
                    "system": system_prompt,
                    "prompt": user_prompt,
                    "stream": False,
                    "options": {"temperature": temperature},
                }
                data = json.dumps(payload).encode("utf-8")
                req = urllib.request.Request(url, data=data, headers={"Content-Type": "application/json"})
                with urllib.request.urlopen(req, timeout=timeout_sec) as resp:
                    res_json = json.loads(resp.read().decode("utf-8"))
                    return str(res_json.get("response", "")).strip() or None
            except Exception:
                pass

        return None
