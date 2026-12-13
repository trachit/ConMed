import atexit
import os
import shutil
import tempfile
import unittest
from types import SimpleNamespace
from unittest.mock import patch

from fastapi.testclient import TestClient

os.environ["CONMED_OFFLINE_MODE"] = "1"
_TMP_DIR = tempfile.mkdtemp(prefix="conmed-tests-")
os.environ["CONMED_DB_PATH"] = os.path.join(_TMP_DIR, "history.db")
atexit.register(shutil.rmtree, _TMP_DIR, ignore_errors=True)

from main import app  # noqa: E402
from Python.model import generate_response, get_client  # noqa: E402


class ConMedBackendTests(unittest.TestCase):
    def setUp(self):
        self.client = TestClient(app)

    def test_health_and_offline_pack(self):
        res = self.client.get("/api/health")
        self.assertEqual(res.status_code, 200)
        self.assertTrue(res.json()["offline_mode"])

        pack = self.client.get("/api/offline/pack?native_language=en&local_language=ja")
        self.assertEqual(pack.status_code, 200)
        self.assertGreaterEqual(len(pack.json()["doctor_prompts"]), 1)

    def test_red_flag_alert_and_japan_number(self):
        res = self.client.post(
            "/api/conDET",
            json={"symptoms": "Sudden chest pain and trouble breathing", "country": "Japan"},
        )
        self.assertEqual(res.status_code, 200)
        data = res.json()
        self.assertTrue(data["urgent"])
        self.assertIn("EMERGENCY: PLEASE SEEK IMMEDIATE MEDICAL ATTENTION", data["response"])
        self.assertIn("119", data["response"])
        self.assertNotIn("% educational topic match", data["response"])

    def test_general_chat_route_works_offline(self):
        res = self.client.post(
            "/api/chat",
            json={"question": "What is a blood test?", "native_language": "en"},
        )
        self.assertEqual(res.status_code, 200)
        self.assertTrue(res.json()["offline"])
        self.assertIn("cannot generate", res.json()["response"])

    def test_gemini_request_uses_server_config_and_language(self):
        captured = {}

        class FakeModels:
            def generate_content(self, **kwargs):
                captured.update(kwargs)
                return SimpleNamespace(text="A simple explanation.")

        client = SimpleNamespace(models=FakeModels())
        response = generate_response(
            client,
            "Explain terms plainly.",
            "What is hypertension?",
            native_language="ja",
        )
        self.assertEqual(captured["model"], "gemini-3.8-flash")
        self.assertIn("Respond in Japanese.", captured["config"]["system_instruction"])
        self.assertIn("A simple explanation.", response)
        self.assertIn("医療情報に関する注意", response)
        from google.genai import types

        types.GenerateContentConfig(**captured["config"])

    def test_google_sdk_client_is_created_without_exposing_key(self):
        from google import genai

        with patch.dict(
            os.environ,
            {"CONMED_PROVIDER": "gemini", "CONMED_OFFLINE_MODE": "0"},
        ), patch("Python.model._api_key", return_value="test-only-key"), patch(
            "Python.model._CLIENT", None
        ):
            client = get_client()

        self.assertIsInstance(client, genai.Client)
        client.close()

    def test_gemini_without_key_returns_actionable_configuration_error(self):
        with patch.dict(
            os.environ,
            {"CONMED_PROVIDER": "gemini", "CONMED_OFFLINE_MODE": "0"},
        ), patch("Python.model._api_key", return_value=None):
            res = self.client.post(
                "/api/chat",
                json={"question": "What is a blood test?"},
            )
        self.assertEqual(res.status_code, 503)
        self.assertIn("GEMINI_API_KEY", res.json()["detail"])

    def test_jargon_and_opt_in_history_with_pii_redaction(self):
        res = self.client.post(
            "/api/conJARG",
            json={
                "jargon": "hypertension (email me at test@example.com or 090-1234-5678)",
                "save_history": True,
                "profile": {"ageGroup": "30s", "country": "Japan", "language": "en", "localLanguage": "ja"},
            },
        )
        self.assertEqual(res.status_code, 200)
        conv_id = res.json()["conversation_id"]
        self.assertIsNotNone(conv_id)

        hist = self.client.get(f"/api/history?conversation_id={conv_id}").json()["messages"]
        self.assertEqual(len(hist), 2)
        self.assertNotIn("test@example.com", hist[0]["content"])
        self.assertIn("[REDACTED_EMAIL]", hist[0]["content"])

        deleted = self.client.delete(f"/api/history/{conv_id}").json()
        self.assertEqual(deleted["deleted_messages"], 2)


if __name__ == "__main__":
    unittest.main()
