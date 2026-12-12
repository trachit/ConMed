# conMED

conMED is a medical-literacy assistant prototype. Its React frontend currently
uses a clearly labeled local demo service; it does not provide medical advice.

## Run the frontend

```sh
cd frontend
npm install
npm run dev
```

The Vite development server proxies `/api` to `http://127.0.0.1:8000`. Set
`VITE_API_BASE_URL` to use a different backend, and set `VITE_USE_MOCKS=false`
to use the API routes currently implemented by FastAPI.

## Build and serve through FastAPI

```sh
cd frontend
npm run build
cd ..
uvicorn main:app --reload
```

The frontend is served from `/` and its built assets from `/assets`.
