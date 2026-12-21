"""Optional loopback OAuth for installations already using the xAI login flow."""

from __future__ import annotations

import base64
import hashlib
import json
import math
import secrets
import threading
import time
import urllib.error
import urllib.parse
import urllib.request
import webbrowser
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

from storage import write_private_json

CLIENT_ID = "b1a00492-073a-47ea-816f-4c329264a828"
SCOPE = "openid profile email offline_access grok-cli:access api:access"
REDIRECT_HOST = "127.0.0.1"
REDIRECT_PORT = 56121
REDIRECT_PATH = "/callback"
REDIRECT_URI = f"http://{REDIRECT_HOST}:{REDIRECT_PORT}{REDIRECT_PATH}"
DISCOVERY_URL = "https://auth.x.ai/.well-known/openid-configuration"
TOKEN_PATH = Path(__file__).resolve().parent / "oauth" / "xai_oauth_tokens.json"
REFRESH_SKEW_SECONDS = 15 * 60
_REFRESH_LOCK = threading.Lock()


def _b64url(data: bytes) -> str:
    return base64.urlsafe_b64encode(data).rstrip(b"=").decode("ascii")


def _pkce_pair() -> tuple[str, str]:
    verifier = _b64url(secrets.token_bytes(32))
    challenge = _b64url(hashlib.sha256(verifier.encode("ascii")).digest())
    return verifier, challenge


def _request_json(request: str | urllib.request.Request, timeout: int) -> dict:
    try:
        with urllib.request.urlopen(request, timeout=timeout) as response:
            return json.loads(response.read().decode("utf-8"))
    except urllib.error.HTTPError as error:
        error.close()
        raise


def _discover() -> dict:
    try:
        data = _request_json(DISCOVERY_URL, timeout=10)
        if not isinstance(data, dict) or data.get("issuer") != "https://auth.x.ai":
            return {}
        return {
            key: value
            for key in ("authorization_endpoint", "token_endpoint")
            if isinstance(value := data.get(key), str) and value.startswith("https://auth.x.ai/")
        }
    except (OSError, ValueError):
        return {}


def _token_endpoint() -> str:
    return _discover().get("token_endpoint") or "https://auth.x.ai/oauth2/token"


def _post_form(url: str, fields: dict) -> dict:
    body = urllib.parse.urlencode(fields).encode("utf-8")
    request = urllib.request.Request(url, data=body, method="POST")
    return _request_json(request, timeout=20)


def _read_tokens() -> dict | None:
    if not TOKEN_PATH.exists():
        return None
    try:
        payload = json.loads(TOKEN_PATH.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return None
    tokens = payload.get("tokens") if isinstance(payload, dict) else None
    if not isinstance(tokens, dict) or not isinstance(tokens.get("access_token"), str):
        return None
    if not tokens["access_token"].strip():
        return None
    return tokens


def _write_tokens(tokens: dict) -> None:
    write_private_json(TOKEN_PATH, {"version": 1, "tokens": tokens})


def _expires_soon(tokens: dict) -> bool:
    try:
        expiration = float(tokens.get("expires_at", 0))
    except (TypeError, ValueError, OverflowError):
        return True
    return not math.isfinite(expiration) or time.time() + REFRESH_SKEW_SECONDS >= expiration


def _issued_tokens(issued: dict, previous_refresh: str | None = None) -> dict | None:
    if not isinstance(issued, dict):
        return None
    access = issued.get("access_token")
    if not isinstance(access, str) or not access.strip():
        return None
    try:
        lifetime = float(issued.get("expires_in", 3600))
    except (TypeError, ValueError, OverflowError):
        return None
    if not math.isfinite(lifetime) or lifetime <= 0:
        return None
    return {
        "access_token": access,
        "refresh_token": issued.get("refresh_token") or previous_refresh,
        "token_type": issued.get("token_type", "Bearer"),
        "expires_at": time.time() + lifetime,
        "scope": issued.get("scope"),
    }


def _refresh(tokens: dict) -> dict | None:
    refresh_token = tokens.get("refresh_token")
    if not isinstance(refresh_token, str) or not refresh_token:
        return None
    try:
        issued = _post_form(
            _token_endpoint(),
            {
                "grant_type": "refresh_token",
                "refresh_token": refresh_token,
                "client_id": CLIENT_ID,
            },
        )
    except (OSError, ValueError):
        return None
    return _issued_tokens(issued, refresh_token)


def get_access_token() -> str | None:
    # Multiple Discord channels can request a token at once. Rotate only once.
    with _REFRESH_LOCK:
        tokens = _read_tokens()
        if not tokens:
            return None
        if _expires_soon(tokens):
            refreshed = _refresh(tokens)
            if not refreshed:
                return None
            tokens = refreshed
            _write_tokens(tokens)
        return tokens["access_token"]


def token_shape() -> dict:
    tokens = _read_tokens() or {}
    access_token = tokens.get("access_token") or ""
    return {
        "stored": bool(access_token),
        "len": len(access_token),
        "has_refresh": bool(tokens.get("refresh_token")),
        "expires_soon": _expires_soon(tokens) if access_token else None,
    }


class _Callback(BaseHTTPRequestHandler):
    def do_GET(self):
        url = urllib.parse.urlsplit(self.path)
        if url.path != REDIRECT_PATH:
            self.send_error(404)
            return
        query = urllib.parse.parse_qs(url.query)
        code = query.get("code", [None])[0]
        error = query.get("error", [None])[0]
        if query.get("state") != [self.server.expected_state] or not (code or error):
            self.send_error(400)
            return
        with self.server.callback_lock:
            if self.server.code or self.server.error:
                self.send_error(409)
                return
            self.server.code, self.server.error = code, error
        body = (
            "로그인 요청이 취소되었습니다."
            if error
            else "인증 응답을 받았습니다. 터미널에서 완료 여부를 확인하세요."
        )
        payload = body.encode("utf-8")
        self.send_response(200)
        self.send_header("Content-Type", "text/plain; charset=utf-8")
        self.send_header("Cache-Control", "no-store")
        self.send_header("Referrer-Policy", "no-referrer")
        self.send_header("Content-Length", str(len(payload)))
        self.end_headers()
        self.wfile.write(payload)

    def log_message(self, fmt, *args):
        return


def login(timeout: float = 600.0) -> bool:
    verifier, challenge = _pkce_pair()
    state = _b64url(secrets.token_bytes(16))
    endpoints = _discover()
    authorize = endpoints.get("authorization_endpoint") or "https://auth.x.ai/oauth2/authorize"
    query = urllib.parse.urlencode(
        {
            "response_type": "code",
            "client_id": CLIENT_ID,
            "redirect_uri": REDIRECT_URI,
            "scope": SCOPE,
            "state": state,
            "code_challenge": challenge,
            "code_challenge_method": "S256",
            "prompt": "consent",
            "access_type": "offline",
        }
    )
    auth_url = f"{authorize}?{query}"
    try:
        server = ThreadingHTTPServer((REDIRECT_HOST, REDIRECT_PORT), _Callback)
    except OSError as error:
        print(f"callback port {REDIRECT_PORT} is busy: {error}", flush=True)
        return False
    with server:
        server.expected_state = state
        server.callback_lock = threading.Lock()
        server.code = server.error = None
        server.timeout = 0.5
        deadline = time.monotonic() + timeout
        try:
            opened = webbrowser.open(auth_url)
        except (webbrowser.Error, OSError):
            opened = False
        if not opened:
            print(auth_url, flush=True)
        while time.monotonic() < deadline and not (server.code or server.error):
            server.handle_request()

    if server.error or not server.code:
        print("login did not finish", flush=True)
        return False
    try:
        issued = _post_form(
            endpoints.get("token_endpoint") or "https://auth.x.ai/oauth2/token",
            {
                "grant_type": "authorization_code",
                "code": server.code,
                "redirect_uri": REDIRECT_URI,
                "client_id": CLIENT_ID,
                "code_verifier": verifier,
            },
        )
        tokens = _issued_tokens(issued)
        if not tokens:
            print("token exchange returned invalid data", flush=True)
            return False
        _write_tokens(tokens)
    except (OSError, ValueError) as error:
        print(f"login failed ({type(error).__name__})", flush=True)
        return False
    print(f"saved {TOKEN_PATH}", flush=True)
    return True


if __name__ == "__main__":
    raise SystemExit(0 if login() else 1)
