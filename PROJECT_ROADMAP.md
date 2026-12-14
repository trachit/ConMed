# conMED 2.0 Project Roadmap

Updated: 2026-12-14

This roadmap distinguishes verified baseline behavior from proposed work.
Major implementation begins only after the reference comparison and research
design are recorded.

| Phase | Status | Evidence / next gate |
|---|---|---|
| 0 — Repository audit and backup | **Complete** | `main` was clean at `cb16432`; local backup branch `conmed-2.0-pre-audit-cb16432` created. Baseline backend suite: 7 tests passed. Frontend TypeScript/Vite production build passed. |
| 1 — Required reference investigation | **Complete** | Inspected READMEs, current trees, and representative ingestion, retrieval, generation, API, test, and evaluation source for all four repositories; checked license files/endpoints and relevant model cards/papers. See `REFERENCE_ARCHITECTURE_ANALYSIS.md` and `THIRD_PARTY_REFERENCES.md`. |
| 2 — Architecture and methodology | **Complete (proposal)** | Proposed modular monolith, data provenance, controlled A/B/C arms, ablations, dataset/reviewer plan, metrics, and statistical approach documented. No system design is represented as implemented. |
| 3 — Repair current frontend/backend communication | **Partially complete** | Existing API calls remain intact; the UI now polls `/api/health` every 30 seconds and distinguishes responding, unconfigured, offline, and unavailable states in English/Japanese. Frontend build, 7 backend tests, and local frontend-to-FastAPI proxy smoke tests for health and all four chat routes pass in offline mode. Live Gemini/provider connectivity and production deployment remain unverified. |
| 4 — Reproducible document ingestion | **Not started** | Gate: item-level source/license policy, metadata schema, idempotent ingestion, fixture-driven parser tests. |
| 5 — Dense and hybrid retrieval | **Not started** | Gate: interchangeable embedding/retriever interfaces, Japanese tokenization choice, offline retrieval benchmark and latency. |
| 6 — Grounded generation and citation validation | **Not started** | Gate: typed response/evidence schema, deterministic citation-to-passage mapping, insufficient-evidence handling and tests. |
| 7 — English/Japanese support | **Partial baseline only** | UI/backend include multiple language options; reviewed medical terminology corpus, bilingual source alignment and reviewer study are absent. |
| 8 — Medical safety | **Prototype only** | String-based red-flag policy exists but has no qualified medical review or validation. No clinical safety claims. |
| 9 — Three-system experiments | **Not started** | Gate: fixed model/corpus/dataset/config manifest and A/B/C plus component ablations. |
| 10 — Evaluation/statistics | **Not started** | Gate: reviewed gold annotations, paired statistical plan, confidence intervals, leakage analysis, and complete result output. |
| 11 — Research dashboard | **Not started** | Gate: render only immutable, real experiment outputs; clearly identify missing or demo data. |
| 12 — Tests/docs/deployment | **Partial baseline only** | Existing backend tests and frontend build; no RAG integration tests or persistent index deployment. |
| 13 — Paper and science-fair materials | **Not started** | Gate: use real methods/results and clearly label pending sections; no fabricated outcomes. |

## Immediate sequence

1. Review and approve the proposed architecture and prospective evaluation
   design before adding large dependencies or acquiring corpus data.
2. Establish allowed sources and item-level licensing, beginning with a small
   text/PDF fixture corpus for tests.
3. Implement an offline ingestion prototype in the current Python package,
   preserving FastAPI routes and the existing React application.
4. Add dense and BM25 baselines only after deterministic corpus/index contracts
   exist; measure resource requirements before deployment decisions.
5. Add evidence-grounded generation, citation validation, and UI source
   display as a coherent API-to-UI increment.
6. Build/review the English/Japanese dataset with qualified reviewers before
   running confirmatory answer-quality comparisons.

## Unresolved dependencies and risks

- A server-side Gemini key is required for live generation tests; none is
  assumed to be configured.
- The current Vercel Python deployment may not support large embedding
  dependencies, model files, or persistent index storage. Measure before
  attempting deployment.
- Three reference repositories have no repository-level license file. Their
  code is not copied.
- Qualified medical and bilingual reviewers have not been identified.
- Source document usage rights and version currency must be checked per item.
- The current red-flag phrase list and PII regexes are unvalidated prototypes.
- No RAG evaluation dataset or actual conMED research results exist yet.
