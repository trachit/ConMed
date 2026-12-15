import os

import httpx
from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse, Response

app = FastAPI(docs_url=None, redoc_url=None, openapi_url=None)

BACKEND_URL = os.getenv("CONMED_BACKEND_URL", "").rstrip("/")
API_ACCESS_KEY = os.getenv("CONMED_API_ACCESS_KEY", "")
REQUEST_TIMEOUT = float(os.getenv("CONMED_BACKEND_TIMEOUT", "240"))


@app.api_route(
    "/{path:path}",
    methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
)
async def forward_request(path: str, request: Request):
    if not BACKEND_URL or not API_ACCESS_KEY:
        return JSONResponse(
            status_code=503,
            content={"detail": "The medical API backend is not configured."},
        )

    upstream_path = path.lstrip("/")
    if not upstream_path.startswith("api/") and upstream_path != "api":
        upstream_path = f"api/{upstream_path}"
    url = f"{BACKEND_URL}/{upstream_path}"
    if request.url.query:
        url = f"{url}?{request.url.query}"

    headers = {"Authorization": f"Bearer {API_ACCESS_KEY}"}
    content_type = request.headers.get("content-type")
    if content_type:
        headers["Content-Type"] = content_type

    try:
        async with httpx.AsyncClient(timeout=REQUEST_TIMEOUT) as client:
            upstream = await client.request(
                request.method,
                url,
                headers=headers,
                content=await request.body(),
            )
    except httpx.TimeoutException:
        return JSONResponse(status_code=504, content={"detail": "The medical service timed out."})
    except httpx.RequestError:
        return JSONResponse(status_code=502, content={"detail": "The medical service is unavailable."})

    response_headers = {}
    if upstream.headers.get("content-type"):
        response_headers["Content-Type"] = upstream.headers["content-type"]
    return Response(
        content=upstream.content,
        status_code=upstream.status_code,
        headers=response_headers,
    )
