# conMED frontend

Responsive React + TypeScript frontend for the local conMED medical education app.

## Development

Requires Node.js 20.19+ or 22.12+.

```bash
npm ci
npm run dev
```

By default, Vite proxies `/api` requests to `http://localhost:8000`, so start the FastAPI app from the repository root in another terminal. To point directly to another backend, copy `.env.example` to `.env.local` and set `VITE_API_BASE_URL`, for example:

```dotenv
VITE_API_BASE_URL=http://localhost:8000/api
```

If using a direct cross-origin URL, add the Vite origin to the backend's `CORS_ORIGINS`.

The Vercel deployment serves this frontend with a small API proxy at `/api`. The proxy forwards requests to the GPU-enabled backend configured by the server-side `CONMED_BACKEND_URL` and `CONMED_API_ACCESS_KEY` environment variables. Do not configure backend credentials as `VITE_*` variables.

## Build and lint

```bash
npm run build
npm run lint
npm run preview
```

The production bundle is written to `dist/`.

## Features

- Onboarding, dashboard, symptom education, treatment explanations, medical-term explanations, condition Q&A, conversation history, and profile/privacy controls.
- Light/dark theme preference and localStorage fallback for profile and conversation metadata.
- A typed API client with request timeouts and safe GET retries; AI POST requests are not retried automatically.
- Emergency symptom notices and a medical-information disclaimer on generated responses.

conMED provides general education only. It cannot diagnose, and it is not a substitute for emergency or professional medical care.
