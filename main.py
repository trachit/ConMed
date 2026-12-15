"""
conMED FastAPI Application Entry Point.
"""
import os
import logging
import hmac
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse, JSONResponse

from APIs.routes import router
from Python.database import init_db

# Configure logging
logging.basicConfig(
    level=os.getenv("LOG_LEVEL", "INFO"),
    format="%(asctime)s - %(name)s - %(levelname)s - %(message)s",
)
logger = logging.getLogger(__name__)

# CORS configuration
CORS_ORIGINS = os.getenv("CORS_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173").split(",")
CONMED_API_ACCESS_KEY = os.getenv("CONMED_API_ACCESS_KEY")
CONMED_REQUIRE_API_KEY = os.getenv("CONMED_REQUIRE_API_KEY", "false").lower() == "true"


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Application lifespan handler."""
    # Startup
    logger.info("Starting conMED API...")
    init_db()
    logger.info("Database initialized")
    yield
    # Shutdown
    logger.info("Shutting down conMED API...")


app = FastAPI(
    title="conMED API",
    description="Medical information assistant API",
    version="1.0.0",
    lifespan=lifespan,
    docs_url="/docs",
    redoc_url="/redoc",
)

# Add CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.middleware("http")
async def protect_api(request, call_next):
    if request.url.path.startswith("/api/") and request.url.path != "/api/health" and request.method != "OPTIONS":
        if not CONMED_API_ACCESS_KEY:
            if CONMED_REQUIRE_API_KEY:
                return JSONResponse(
                    status_code=503,
                    content={"detail": "API authentication is not configured."},
                )
        else:
            provided = request.headers.get("authorization", "")
            expected = f"Bearer {CONMED_API_ACCESS_KEY}"
            if not hmac.compare_digest(provided, expected):
                return JSONResponse(
                    status_code=401,
                    content={"detail": "Authentication required."},
                    headers={"WWW-Authenticate": "Bearer"},
                )
    return await call_next(request)


# Include API routes
app.include_router(router, prefix="/api")


# Global exception handler
@app.exception_handler(Exception)
async def global_exception_handler(request, exc):
    logger.error(f"Unhandled exception: {exc}", exc_info=True)
    return JSONResponse(
        status_code=500,
        content={"success": False, "error": "Internal server error"},
    )


# Serve frontend in production (optional)
# HTML directory doesn't exist, so we skip static file mounting for now
# If you build the frontend and place it in ./HTML, uncomment:
# app.mount("/static", StaticFiles(directory="HTML"), name="static")


@app.get("/")
async def root():
    """Root endpoint - API info."""
    return {
        "name": "conMED API",
        "version": "1.0.0",
        "description": "Medical information assistant API",
        "docs": "/docs",
        "health": "/api/health",
    }


@app.get("/api")
async def api_root():
    """API root endpoint."""
    return {
        "endpoints": {
            "health": "/api/health",
            "ready": "/api/ready",
            "conDET": "/api/conDET",
            "conEX": "/api/conEX",
            "conJARG": "/api/conJARG",
            "conASK": "/api/conASK",
            "user_profile": "/api/user/profile",
            "conversations": "/api/conversations",
        }
    }


if __name__ == "__main__":
    import uvicorn

    host = os.getenv("HOST", "0.0.0.0")
    port = int(os.getenv("PORT", "8000"))
    debug = os.getenv("DEBUG", "false").lower() == "true"

    uvicorn.run(
        "main:app",
        host=host,
        port=port,
        reload=debug,
        log_level=os.getenv("LOG_LEVEL", "info").lower(),
    )