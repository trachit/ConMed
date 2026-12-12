from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

from Python.conDET import check_symptoms
from Python.conEX import check_treatment
from Python.conJARG import check_jargon
from Python.model import get_model

router = APIRouter()
# Do not load model at import time; `get_model()` will load on first request (cached).


class SymptomsRequest(BaseModel):
    symptoms: str


class TreatmentRequest(BaseModel):
    treatment: str


class JargonRequest(BaseModel):
    jargon: str


@router.post("/conDET")
async def check_symptoms_endpoint(request: SymptomsRequest):
    try:
        tokenizer, model = get_model()
        response = check_symptoms(tokenizer, model, request.symptoms)
        return {"response": response}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/conEX")
async def check_treatment_endpoint(request: TreatmentRequest):
    try:
        tokenizer, model = get_model()
        response = check_treatment(tokenizer, model, request.treatment)
        return {"response": response}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/conJARG")
async def check_jargon_endpoint(request: JargonRequest):
    try:
        tokenizer, model = get_model()
        response = check_jargon(tokenizer, model, request.jargon)
        return {"response": response}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
