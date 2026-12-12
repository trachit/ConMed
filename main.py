from pathlib import Path

from fastapi import FastAPI
from fastapi import HTTPException
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from APIs.routes import router

FRONTEND_DIST = Path(__file__).resolve().parent / "frontend" / "dist"

app = FastAPI()
app.include_router(router, prefix="/api")
app.mount(
    "/assets",
    StaticFiles(directory=FRONTEND_DIST / "assets", check_dir=False),
    name="assets",
)


@app.get("/")
async def root() -> FileResponse:
    index_file = FRONTEND_DIST / "index.html"
    if not index_file.is_file():
        raise HTTPException(
            status_code=503,
            detail="Frontend build not found. Run `npm run build` in the frontend directory.",
        )
    return FileResponse(index_file)