---
title: conMED API
sdk: docker
app_port: 7860
suggested_hardware: t4-small
---

# conMED

conMED is a local medical information and education app. It pairs a FastAPI backend with a React interface and the MedGemma instruction-tuned model. It is not a diagnostic tool or a substitute for professional medical care.

## Requirements

- Python version supported by PyTorch on your platform (Python 3.15 CPU wheels were used for this setup)
- Node.js 20.19+ or 22.12+
- Hugging Face access to `google/medgemma-1.5-4b-it` and an access token
- A supported accelerator is recommended; model downloads and inference require substantial disk space and memory

## Setup

```bash
python -m venv .venv
source .venv/bin/activate          # Windows: .venv\Scripts\activate
python -m pip install --upgrade pip
python -m pip cache purge
printf 'torch==2.15.0+cpu\n' > /tmp/conmed-torch-constraints.txt
python -m pip install --no-cache-dir -r requirements.txt \
  --constraint /tmp/conmed-torch-constraints.txt \
  --extra-index-url https://download.pytorch.org/whl/cpu
rm /tmp/conmed-torch-constraints.txt
cp .env.example .env
```

The install command selects a CPU-only PyTorch wheel to avoid downloading large CUDA libraries in disk-constrained environments. For GPU inference, install the PyTorch wheel matching your CUDA setup and platform instead. Set `HF_TOKEN` in `.env` to a Hugging Face token that has accepted the model's terms. Never commit `.env`. Adjust `DEVICE`, `TORCH_DTYPE`, `DATABASE_URL`, and `CORS_ORIGINS` for your machine as needed. The default database is the local SQLite file `conmed.db`.

Install and run the frontend in a second terminal:

```bash
cd frontend
npm ci
cp .env.example .env.local  # Optional; the Vite /api proxy works without this file
npm run dev
```

The local Vite server runs at http://localhost:5173 and proxies `/api` requests to FastAPI on port 8000. To use a different backend, set `VITE_API_BASE_URL` in `frontend/.env.local`.

Start the backend from the repository root:

```bash
python main.py
```

The API is available at http://localhost:8000, with interactive documentation at http://localhost:8000/docs and ReDoc at http://localhost:8000/redoc. Model weights load lazily on the first medical request; the health endpoint reports the model status.

## Deploy frontend and backend

Vercel serves the React frontend and a small authenticated API proxy. The MedGemma backend runs in a GPU-enabled Hugging Face Docker Space because its model dependencies exceed Vercel's serverless function bundle limit.

1. Create a Hugging Face Space from this repository, select **Docker**, and choose GPU hardware. `t4-small` is suggested as a starting point for the 4B model; confirm current hardware availability and pricing in Hugging Face before enabling it.
2. Add these Space secrets in its **Settings**: `HF_TOKEN` (a fresh token with access to the gated MedGemma model) and `CONMED_API_ACCESS_KEY` (generate a unique value with `python -c "import secrets; print(secrets.token_urlsafe(48))"`). Never commit or paste secrets into chat.
3. Configure the Vercel project environment with `CONMED_BACKEND_URL=https://<space-owner>-<space-name>.hf.space` and the same `CONMED_API_ACCESS_KEY`. The Vercel proxy forwards `/api/*` requests and supplies the secret server-side; the browser never receives it.
4. Configure persistent Space storage mounted at `/data` if you want SQLite conversation history to survive Space restarts, then set `DATABASE_URL=sqlite:////data/conmed.db` in Space variables. Without persistent storage, treat saved server history as temporary.
5. Redeploy Vercel. Its existing deployment protection remains enabled. The Space API rejects requests without the proxy key; `/api/health` is intentionally public for health checks.

The local Vercel config has separate frontend and lightweight API-proxy services. If your Vercel project is linked to this repository, Git pushes trigger deployments.

## API overview

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/api/health`, `/api/ready` | Service and model readiness |
| POST | `/api/conDET` | General symptom information (not diagnosis) |
| POST | `/api/conEX` | Treatment and procedure education |
| POST | `/api/conJARG` | Medical term explanations |
| POST | `/api/conASK` | Questions about an existing diagnosis, with ordered `history[]` |
| POST / GET / PATCH | `/api/user/profile` | Create, retrieve, and update a single-user profile |
| GET | `/api/conversations?profile_id=...` | List saved conversations |
| GET / DELETE | `/api/conversations/{conversation_id}` | Retrieve or delete a saved conversation |
| DELETE | `/api/user/{profile_id}/history` | Clear the profile's saved conversations |

Core requests accept `language`, `age_group`, `user_profile_id`, and `save_to_history`. `conASK` additionally accepts `condition`, `question`, `history`, and `conversation_id`. See `/docs` for exact schemas and parameters. Conversations are saved only when a profile ID is provided and saving is enabled.

## Safety and privacy

- The interface displays emergency guidance when emergency symptoms are mentioned. In an emergency, contact local emergency services rather than waiting for an AI response.
- Symptom information is non-diagnostic. Treatment explanations do not recommend changing or stopping care, and jargon explanations define terminology without diagnosing.
- Every answer includes an informational-use disclaimer. Discuss medical concerns and care decisions with a qualified healthcare professional.
- Profile and conversation storage controls are available in the app. SQLite data is stored locally by default; exported JSON files are the user's responsibility.
- No login is required. Do not use this app to store information you are not comfortable keeping on this device.

## Tests and builds

```bash
python -m pytest -q
cd frontend
npm run build
npm run lint
```

## Troubleshooting

- **Model access denied:** confirm the Hugging Face account has accepted the gated model terms and that `HF_TOKEN` is set in `.env`.
- **Model unavailable / out of memory:** inspect `DEVICE` and `TORCH_DTYPE`, use a supported PyTorch/Python combination, and ensure enough RAM/VRAM and free disk space for model weights.
- **Frontend cannot connect:** confirm the backend is listening on port 8000. The Vite proxy expects `http://localhost:8000`; for direct API access set `VITE_API_BASE_URL` and include the frontend origin in `CORS_ORIGINS`.
- **SQLite or profile errors:** verify that the process can write to the directory in `DATABASE_URL`. Use an absolute SQLite path if starting the backend from another working directory.
- **Disk quota during install:** run `python -m pip cache purge`, check free space, and retry installation. PyTorch and model weights are large downloads.
