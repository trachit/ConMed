# conMED

conMED is a medical-literacy assistant prototype. Its React frontend currently
uses a clearly labeled local demo service; it does not provide medical advice.

## Run the frontend

```sh
cd frontend
npm install
npm run dev
```

Run the API separately in another terminal:

```sh
uvicorn main:app --reload
```

The Vite development server proxies `/api` to `http://127.0.0.1:8000`. Set
`VITE_API_BASE_URL` to use a different local backend. The frontend defaults to
local demo responses; `VITE_USE_MOCKS=false` switches it to the implemented
FastAPI routes.

## Deploy on Vercel

The root `vercel.json` defines two services: `frontend` serves the Vite build,
and `app` serves the FastAPI API. `/api/*` requests route to `app`; other paths
route to `frontend`. The frontend calls the API through same-origin `/api`
paths, so no client-side service URL or runtime binding is needed.

```sh
npx vercel dev
```

The Vercel Python service currently declares only its FastAPI startup
dependencies. The MedGemma runtime (`torch`/`transformers`) is loaded on the
first API request but is not included in `requirements.txt`; deployable model
inference needs a separate hosting/runtime decision.
