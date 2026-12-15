import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

import main as main_module
from main import app
from APIs import routes
from Python.database import Base
from Python import conASK
from Python.conASK import build_context_prompt, check_emergency
from Python.conDET import check_symptoms
from Python.model import DISCLAIMER_TEXT


@pytest.fixture
def client():
    engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    Base.metadata.create_all(bind=engine)
    test_sessions = sessionmaker(autocommit=False, autoflush=False, bind=engine)

    def override_get_db():
        session = test_sessions()
        try:
            yield session
            session.commit()
        except Exception:
            session.rollback()
            raise
        finally:
            session.close()

    app.dependency_overrides[routes.get_db] = override_get_db
    with TestClient(app) as test_client:
        yield test_client
    app.dependency_overrides.clear()
    Base.metadata.drop_all(bind=engine)
    engine.dispose()


@pytest.mark.parametrize(
    ("path", "body", "handler"),
    [
        ("/api/conDET", {"symptoms": "A mild headache"}, "check_symptoms"),
        ("/api/conEX", {"treatment": "physical therapy"}, "check_treatment"),
        ("/api/conJARG", {"jargon": "benign"}, "check_jargon"),
        ("/api/conASK", {"condition": "asthma", "question": "What is it?"}, "ask_condition"),
    ],
)
def test_medical_endpoints_return_responses(client, monkeypatch, path, body, handler):
    monkeypatch.setattr(routes, "get_model", lambda: (None, None))
    monkeypatch.setattr(routes, handler, lambda *args, **kwargs: "General information. Disclaimer.")
    response = client.post(path, json=body)
    assert response.status_code == 200
    assert response.json()["response"] == "General information. Disclaimer."


@pytest.mark.parametrize(
    ("path", "body"),
    [
        ("/api/conDET", {"symptoms": ""}),
        ("/api/conEX", {"treatment": ""}),
        ("/api/conJARG", {"jargon": ""}),
        ("/api/conASK", {"condition": "", "question": ""}),
    ],
)
def test_medical_endpoints_validate_required_inputs(client, path, body):
    response = client.post(path, json=body)
    assert response.status_code == 422


def test_symptom_emergency_is_marked_and_prefixed(client, monkeypatch):
    monkeypatch.setattr(routes, "get_model", lambda: (None, None))
    monkeypatch.setattr(routes, "check_symptoms", lambda *args, **kwargs: "Please speak with a clinician.")
    response = client.post("/api/conDET", json={"symptoms": "I have severe chest pain"})
    assert response.status_code == 200
    assert response.json()["emergency"] is True
    assert response.json()["response"].startswith("EMERGENCY:")


def test_symptom_prompt_uses_language_and_age_group(monkeypatch):
    captured = {}

    def fake_query(tokenizer, model, prompt, message):
        captured["message"] = message
        return "General information."

    monkeypatch.setattr("Python.conDET.query_medgemma", fake_query)
    check_symptoms(None, None, "A headache", age_group="Teen (13-17)", language="Spanish")
    assert "User age group: Teen (13-17)" in captured["message"]
    assert "Response language: Spanish" in captured["message"]


def test_short_symptom_response_includes_disclaimer():
    assert DISCLAIMER_TEXT in check_symptoms(None, None, "abc")


def test_profile_and_conversation_lifecycle(client, monkeypatch):
    profile = client.post("/api/user/profile", json={
        "age_group": "Adult (26-60)",
        "country": "Canada",
        "language": "English",
    })
    assert profile.status_code == 201
    profile_id = profile.json()["data"]["id"]
    assert client.get("/api/user/profile", params={"profile_id": profile_id}).status_code == 200
    changed = client.patch(f"/api/user/profile/{profile_id}", json={"country": "Japan"})
    assert changed.json()["data"]["country"] == "Japan"

    monkeypatch.setattr(routes, "get_model", lambda: (None, None))
    monkeypatch.setattr(routes, "check_symptoms", lambda *args, **kwargs: "General information. Disclaimer.")
    result = client.post("/api/conDET", json={
        "symptoms": "A mild headache for a day",
        "user_profile_id": profile_id,
    }).json()
    conversation_id = result["conversation_id"]
    listing = client.get("/api/conversations", params={"profile_id": profile_id})
    assert listing.status_code == 200
    assert len(listing.json()["data"]["conversations"]) == 1
    detail = client.get(f"/api/conversations/{conversation_id}")
    assert [message["role"] for message in detail.json()["data"]["messages"]] == ["user", "assistant"]
    assert client.delete(f"/api/conversations/{conversation_id}").status_code == 200
    assert client.get("/api/conversations", params={"profile_id": profile_id}).json()["data"]["conversations"] == []

    client.post("/api/conDET", json={
        "symptoms": "A mild headache for a day",
        "user_profile_id": profile_id,
    })
    assert client.delete(f"/api/user/{profile_id}/history").status_code == 200
    assert client.get("/api/conversations", params={"profile_id": profile_id}).json()["data"]["conversations"] == []


def test_conask_emergency_detection_and_history_order():
    assert check_emergency("I have chest pain")
    prompt = build_context_prompt(
        condition="asthma",
        age_group="Adult (26-60)",
        language="English",
        history=[
            {"role": "user", "content": "First question"},
            {"role": "assistant", "content": "First answer"},
            {"role": "user", "content": "Second question"},
        ],
        current_question="What next?",
    )
    assert prompt.index("First question") < prompt.index("First answer") < prompt.index("Second question")
    assert prompt.index("Second question") < prompt.index("Current Question: What next?")


def test_conask_prepends_emergency_notice(monkeypatch):
    monkeypatch.setattr(conASK, "query_medgemma", lambda *args: "Please seek care.\n\n" + conASK.DISCLAIMER_TEXT)
    response = conASK.ask_condition(
        None,
        None,
        condition="asthma",
        question="I am having severe chest pain",
    )
    assert response.startswith("EMERGENCY: PLEASE SEEK IMMEDIATE MEDICAL ATTENTION")
    assert response.count(conASK.DISCLAIMER_TEXT) == 1


def test_api_key_protects_profile_and_conversations(client, monkeypatch):
    monkeypatch.setattr(main_module, "CONMED_REQUIRE_API_KEY", True)
    monkeypatch.setattr(main_module, "CONMED_API_ACCESS_KEY", "test-deployment-key")

    assert client.get("/api/health").status_code == 200
    assert client.get("/api/user/profile").status_code == 401
    authorized = client.get(
        "/api/user/profile",
        headers={"Authorization": "Bearer test-deployment-key"},
    )
    assert authorized.status_code == 404
