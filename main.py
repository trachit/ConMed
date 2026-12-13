import os

from dotenv import load_dotenv
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

load_dotenv()

from APIs.routes import router

app = FastAPI(
    title="conMED API",
    description=(
        "Medical-literacy support for health education and clinical communication. "
        "It does not diagnose conditions or replace professional medical care."
    ),
    version="1.0.0",
)

origins = [
    origin.strip()
    for origin in os.getenv(
        "CONMED_CORS_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173"
    ).split(",")
    if origin.strip()
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=False,
    allow_methods=["GET", "POST", "DELETE", "OPTIONS"],
    allow_headers=["Content-Type"],
)

app.include_router(router, prefix="/api")