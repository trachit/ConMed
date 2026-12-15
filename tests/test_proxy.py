import importlib.util
from pathlib import Path

import httpx
from fastapi.testclient import TestClient


PROXY_PATH = Path(__file__).parents[1] / "api-proxy" / "main.py"
SPEC = importlib.util.spec_from_file_location("conmed_api_proxy", PROXY_PATH)
assert SPEC and SPEC.loader
proxy = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(proxy)


def test_proxy_requires_backend_configuration():
    proxy.BACKEND_URL = ""
    proxy.API_ACCESS_KEY = ""
    response = TestClient(proxy.app).get("/api/health")
    assert response.status_code == 503


def test_proxy_forwards_api_path_and_secret(monkeypatch):
    captured = {}

    class FakeClient:
        async def __aenter__(self):
            return self

        async def __aexit__(self, *args):
            return None

        async def request(self, method, url, headers, content):
            captured.update(method=method, url=url, headers=headers, content=content)
            return httpx.Response(200, json={"status": "healthy"})

    proxy.BACKEND_URL = "https://medcon-api.hf.space"
    proxy.API_ACCESS_KEY = "server-only-secret"
    monkeypatch.setattr(proxy.httpx, "AsyncClient", lambda timeout: FakeClient())

    response = TestClient(proxy.app).post(
        "/api/conDET?source=web",
        json={"symptoms": "headache"},
    )

    assert response.status_code == 200
    assert captured["url"] == "https://medcon-api.hf.space/api/conDET?source=web"
    assert captured["headers"]["Authorization"] == "Bearer server-only-secret"
    assert b'"symptoms":"headache"' in captured["content"]
