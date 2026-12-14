# conMED

conMED is a medical-literacy assistant prototype for health education. It is
not a diagnostic, treatment, or emergency service.

## conMED 2.0 research status

The current application uses direct Gemini generation; evidence-grounded RAG,
reviewed bilingual evaluation data, and research results have not been
implemented. The pre-implementation repository audit and reference comparison
are documented in:

- [`REFERENCE_ARCHITECTURE_ANALYSIS.md`](REFERENCE_ARCHITECTURE_ANALYSIS.md)
- [`THIRD_PARTY_REFERENCES.md`](THIRD_PARTY_REFERENCES.md)
- [`ARCHITECTURE.md`](ARCHITECTURE.md)
- [`RESEARCH_METHODOLOGY.md`](RESEARCH_METHODOLOGY.md)
- [`EXPERIMENT_DESIGN.md`](EXPERIMENT_DESIGN.md)
- [`PROJECT_ROADMAP.md`](PROJECT_ROADMAP.md)

## Run the backend

```sh
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
```

Set `GEMINI_API_KEY` in `.env` using a key from Google AI Studio. The key stays
on the server; never put it in a `VITE_*` variable or commit it. The API uses
Gemini (`GEMINI_MODEL`, default `gemini-3.8-flash`) for general health education,
symptom literacy, terminology, and treatment explanations. Set
`CONMED_PROVIDER=offline` or `CONMED_OFFLINE_MODE=1` to exercise deterministic
offline responses without a Google key.

Start the API:

```sh
uvicorn main:app --reload
```

## Run the frontend

In another terminal:

```sh
cd frontend
npm install
npm run dev
```

The frontend uses the API by default. To explicitly switch to local sample
responses, set `VITE_USE_MOCKS=true` in `frontend/.env.local`. The Vite
development server proxies `/api` to `http://127.0.0.1:8000`.

The frontend sends the question, selected response language, and country (for
emergency-number guidance); it does not send locally stored conditions,
medications, or other profile fields. In API mode, question text is sent to
Google Gemini; avoid entering identifying details. Conversation history stays
in the browser unless server-side history is explicitly opted into.

## Deploy on Vercel

The root `vercel.json` defines two services: `frontend` serves the Vite build,
and `app` serves the FastAPI API. `/api/*` requests route to `app`; other paths
route to `frontend`. The frontend calls the API through same-origin `/api`
paths, so no client-side service URL or runtime binding is needed.

```sh
npx vercel dev
```

Configure `GEMINI_API_KEY` as a server-side environment variable for the `app`
service. Keep `VITE_USE_MOCKS` unset or set to `false` for the `frontend`
service so its production bundle calls the API. Do not expose the Google key
as a frontend variable. Google API quotas, billing, and service availability
apply.

The API redacts common direct identifiers before sending question text to
Gemini, but this is not a substitute for avoiding sensitive identifying details.
conMED provides educational information only and cannot diagnose or recommend
changes to treatment. Emergency warning phrases are checked before model calls;
if there may be an emergency, contact local emergency services immediately.

Run backend tests with:

```sh
python -m unittest discover -s tests
```
