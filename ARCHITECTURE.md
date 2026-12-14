# conMED Architecture

**Status:** Proposed architecture, based on repository audit and reference
analysis. The RAG architecture described here is a plan, not functionality
already present in the application.

## Existing application (audited baseline)

- **Frontend:** React 18, TypeScript, Vite, CSS, modular components, local
  browser storage, existing English/Japanese/Chinese/Korean/Vietnamese UI
  strings.
- **Backend:** FastAPI `main.py`, API routes in `APIs/routes.py`, separate
  response modules in `Python/`, Google Gen AI SDK integration in
  `Python/model.py`.
- **Deployment:** `vercel.json` sends `/api/*` to the Python service and other
  paths to the Vite frontend.
- **Current AI behavior:** questions go directly to Gemini; there is no
  document ingestion, retriever, citation response schema, or evidence viewer.
  The existing deterministic emergency phrase check and offline response are
  not clinically validated.

## Target request path

```text
React chat
  -> typed same-origin FastAPI request (English or Japanese)
  -> request validation and privacy-minimizing normalization
  -> deterministic safety gate
  -> configurable experiment/system selection
       A: configured LLM without external retrieval
       B: dense retrieval
       C: hybrid retrieval + evidence filtering + citation validation
  -> provider interface (server-side credentials and bounded timeout)
  -> structured answer + validated citations + uncertainty + timings
  -> bilingual evidence/source viewer
```

Ingestion and experiment runs are offline commands; user requests must never
trigger unbounded corpus downloads, model installation, or index creation.

## Backend components and contracts

| Component | Responsibility / contract |
|---|---|
| `DocumentSource` / ingestion adapters | Fetch or load only approved, documented source types. Respect source terms and rate limits. |
| `Document` / `Passage` schemas | Stable document and chunk IDs; title, publisher, publication/version date, URL, language, page or documented synthetic location, section, content hash, and license/provenance fields. |
| `Extractor` | PDF and structured XML/HTML adapters convert inputs to page/section-aware text. OCR is a separate opt-in capability and records uncertainty. |
| `Chunker` | Deterministic page/section-aware chunks with versioned parameters. Chunk IDs derive from source identity/version and text hash; duplicate detection is explicit. |
| `Embedder` | `encode_documents` and `encode_query` methods, model ID/revision, dimensionality, normalization, language scope, and license recorded in the index manifest. |
| `VectorIndex` | Persistent local index built offline; search returns passage IDs and scores. Chroma is a candidate implementation, not a hard dependency in the public API schema. |
| `KeywordIndex` | BM25 over the same versioned passage corpus. Tokenization and Japanese lexical analysis must be explicit and evaluated. |
| `Retriever` | Shared result schema; `dense`, `bm25`, and `hybrid_rrf` strategies. Fusion operates on rankings unless calibrated scores justify another method. |
| `EvidenceFilter` | Optional, explicitly configured deterministic or learned filter. Its model/data revision and thresholds are part of the run config. Start disabled until evaluated. |
| `LLMProvider` | Provider-independent interface, backend-only credentials, explicit model/version, bounded input/output, request timeout, and sanitized failures. |
| `CitationValidator` | Parse answer citations and map only to supplied passage IDs. Reject unknown IDs. A valid ID proves traceability, not that the passage supports the claim. |
| `SafetyPolicy` | Deterministic urgent-symptom handling, refusal/abstention, medication boundaries, and a reviewed policy version. Do not treat a string matcher as a clinical triage system. |
| `Answer` schema | Answer text, language, evidence status, uncertainty/refusal reason, citations, system/config ID, and stage timings. Never expose raw provider secrets or internal chain-of-thought. |
| `Evaluation` | Fixed question set and immutable system configurations; writes machine-readable result rows and a manifest rather than overwriting old runs. |

## Proposed package shape

```text
APIs/
  routes.py
Python/
  api_schemas.py
  safety.py
  providers/
  knowledge/
    sources.py
    extraction.py
    chunking.py
    metadata.py
    embeddings.py
    indexes.py
    retrieval.py
    citations.py
    pipeline.py
  evaluation/
  config.py
scripts/
  ingest.py
  evaluate.py
data/
  sources/       # manifests; large/licensed originals are not committed
  indexes/       # generated artifacts ignored by Git
  evaluation/    # reviewed questions and immutable run outputs
```

This is a target, not a requirement to move all existing modules immediately.
Extract functionality only when a phase requires it and preserve the current
routes and UI while contracts are migrated.

## Source and index provenance

Every ingested item must be traceable to a versioned source manifest. At a
minimum record:

- document ID and content checksum;
- title, publisher/institution, and document type;
- publication/update/version date where the source supplies one;
- original URL and access date;
- source language and license/usage terms;
- page number for PDFs, or an explicitly labeled stable section/offset for
  formats without pages;
- extraction, chunking, and embedding configuration revisions.

Do not label a document authoritative based on its file type or domain alone.
Human review of source selection and version currency is required. Rebuilding an
index writes a new version and only changes the active pointer after validation
passes.

## Deployment constraints

The frontend is static and can remain on Vercel. Embedding libraries, model
weights, and a persistent vector index can exceed serverless build, size,
startup, and ephemeral-storage constraints. Before exposing RAG, measure the
actual artifact and cold-start footprint. Prefer a persistent Python API host
with a versioned read-only index artifact or managed vector storage if the
current Vercel Python service cannot meet those constraints. No deployment
change or production migration is part of this architecture phase.

## Security and privacy

- API keys stay server-side; never expose them through `VITE_*` variables.
- Do not log prompts or retrieved health text by default. Log request IDs,
  configuration IDs, timings, status, and bounded error categories.
- Regex redaction is best-effort, not a guarantee of de-identification.
- Obtain explicit user-facing consent before sending question text to an
  external model provider; tell users which provider receives it.
- Do not include optional profile conditions/medications in model requests by
  default. Keep histories local unless the user deliberately opts in.
- Treat retrieved document text as untrusted input; do not execute or follow
  instructions found inside documents.
- No real patient records or identifiable health data in experiments.

## Non-goals for the first RAG milestone

- No diagnostic or treatment recommendation product.
- No local large language model requirement.
- No autonomous web search at answer time.
- No large biomedical corpus import before license and storage review.
- No claim that citations or retrieval make the answer clinically safe.
- No React redesign; preserve current identity and add only evidence-related UI
  after API contracts are stable.
