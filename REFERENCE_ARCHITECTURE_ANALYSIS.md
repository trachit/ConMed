# Reference Architecture Analysis

**Reviewed:** 2026-12-14
**Scope:** Required reference repositories' READMEs, source trees, representative
implementation files, tests/evaluation files, and repository license status.
Exact inspected revisions and licensing notes are in
[`THIRD_PARTY_REFERENCES.md`](THIRD_PARTY_REFERENCES.md).

## Summary

The four projects answer different needs. `medguide-rag` is the smallest
reference for a first evidence-grounded prototype. MedRAG is a medical-RAG
benchmark toolkit, not a small web service. `healthcare-rag` has the most
complete modular example of an end-to-end application and evaluation loop.
RAG² is a published advanced research method, but its code is not a complete,
lightweight reproduction package.

conMED should retain its existing React/TypeScript/Vite frontend and
FastAPI/Python backend, and adopt the **architectural ideas** rather than copy
reference code. A modest offline-built, provenance-preserving corpus with
pluggable BM25/dense/hybrid retrieval and a provider interface fits the project
better than importing any reference repository wholesale.

## Repository comparison

| Reference | What source inspection found | Strengths | Limitations for conMED |
|---|---|---|---|
| **medguide-rag** | `ingest.py` extracts PDF text with PyMuPDF, tracks page offsets, chunks across the document, filters short fragments, and recreates a Chroma collection. `rag.py` loads a dense Sentence-Transformers embedding function and Chroma collection at import, retrieves top-k, places passages in a prompt, and asks Claude to answer only from them. `app.py` exposes simple FastAPI health/ask routes. `eval/run_eval.py` checks expected-source retrieval, presence of a citation marker, and refusal markers. `test_retrieval.py` is a manual sanity script. | Small and easy to understand; clear ingest/query split; page provenance; refusal behavior is explicit; evaluation is included early. | Dense-only; filename/page provenance is thin metadata; rebuild deletes the collection before ingest succeeds; import-time model/index/provider initialization complicates startup; evaluation checks citation presence but does not prove a cited claim is supported by its passage; tiny test set and lexical/refusal substring heuristics. The README reports 12/12 on its own small test set; this is not independently verified evidence for conMED. No repository license file. |
| **MedRAG / MIRAGE** | `src/medrag.py` configures multiple LLMs and retrieval choices; `src/utils.py` implements BM25 and dense retriever/index paths (FAISS, Sentence-Transformers, and corpus-specific encoding). It exposes corpora and retrieval choices and returns retrieved snippets and scores. The README describes five source corpora and evaluation over 7,663 questions in the MIRAGE paper. | Research breadth, named benchmark datasets, distinct retriever/corpus/model combinations, and a clear separation between benchmark toolkit and research outcomes. | Heavy local ML dependencies, large or separately downloaded corpora, English-centric benchmark assumptions, and configuration/legacy dependency complexity. Its task is medical QA benchmark performance, not plain-language bilingual health literacy. Many response templates request definite answers to multiple-choice clinical questions, which conflict with conMED safety requirements. The code does not provide a production-ready public evidence API or claim-level citation verification. |
| **healthcare-rag** | `src/ingestion/loader.py` normalizes JATS XML, openFDA JSON, and PDF into document/block schemas with section and page provenance. `downloader.py` has idempotent PMC/openFDA acquisition and manifests. `hybrid_search.py` implements BM25/vector interfaces and Reciprocal Rank Fusion. `generation/pipeline.py` separates retrieval, reranking, generation, citation mapping, timing, and confidence heuristics. Retrieval and generation metrics have focused pytest coverage. `api/main.py` exposes query, retrieval, document, health, and evaluation routes. The README documents a leakage finding and stratifies retrieval by lexical overlap. | Strongest modular architecture example; actual deterministic mapping of citation marker numbers to retrieved passages; tests explain regressions; useful evaluation separation and explicit failure analysis; its BM25/hybrid choices are empirically testable rather than hidden constants. | Repository has no explicit license in inspected tree. Its README-reported scores are self-published and not reproduced here. Some generation quality measures are LLM-judged; a citation mapping check alone does not establish semantic support. Corpus is English-oriented and includes openFDA labels, not bilingual guideline content. Sentence-transformer, reranker, and local index loading affect deployment/cold start. |
| **RAG²** | `retriever/main.py` encodes rationale queries, retrieves from four precomputed corpus indexes, merges evidence, and reranks; `retrieve.py` handles corpus-specific FAISS/index decoding; `rerank.py` loads MedCPT cross-encoder; `classifier/README.md` documents a Flan-T5 helpful/not-helpful evidence filter trained on rationale-perplexity labels. | Published research explicitly addresses distractor evidence, retrieval-query quality, and corpus retriever bias; provides a valuable advanced research hypothesis. | Repository says its full corpora/embeddings and exact trained filter checkpoint are unavailable, so results cannot be reproduced from the checkout alone. Heavy GPU/transformer dependencies and hard-coded device assumptions appear in the inspected code. No repository-level license file. A rationale generator and learned filter add cost/complexity and may introduce their own errors; do not implement before simpler controlled baselines. |

## Licensing and reuse decision

- MedRAG's repository includes an NCBI Public Domain Notice. Any use still
  requires attribution as requested by that notice; model, corpus, and
  dependency terms remain separate.
- The other three inspected repositories do not include a repository-level
  `LICENSE` file. Their code is not treated as open source for copying or
  redistribution. Only high-level, noncopyrightable architectural ideas and
  research findings inform the design.
- Selected model cards and academic works have separate licenses and citations.
  Model choice and provenance are tracked separately in
  [`THIRD_PARTY_REFERENCES.md`](THIRD_PARTY_REFERENCES.md).

## Proposed adaptations

1. From medguide-rag: make ingestion reproducible, retain page/source metadata,
   explicitly refuse when evidence is inadequate, and evaluate retrieval before
   evaluating generation. Redesign ingestion to be idempotent and avoid
   destructive index replacement on partial failure.
2. From MedRAG/MIRAGE: compare retriever configurations with the same questions
   and model settings; use established retrieval metrics; avoid conclusions
   from one corpus, one query form, or one headline number.
3. From healthcare-rag: use narrow interfaces and typed schemas; separate
   document ingestion, retrieval, provider, citation validation, safety, and
   evaluation; deterministically map citations to stored passages; preserve
   per-stage latency and configuration; test each unit with small fixtures.
4. From RAG²: record evidence filtering and query reformulation as possible
   later ablations. The initial conMED design will not reproduce a rationale
   generator or train a filter without accessible licensed data, a compute
   budget, and a demonstrated need.

## Final architecture decision

Keep the current web application intact and evolve the backend as a **modular
monolith**. Build a separate, offline ingestion/index command and load an
immutable index artifact in the API. Define common document/chunk/retrieval/
answer schemas, an embedding interface, a retriever interface, and an LLM
provider interface. Implement a dense retriever and a BM25 retriever, then RRF
hybrid retrieval. Validate citations against the retrieved chunk IDs and
metadata in application code. Add a conservative abstention path when the
corpus or evidence is insufficient.

Use lightweight deterministic tests and small fixtures for development; run
embedding and provider experiments as explicit commands. Do not download large
corpora or model weights as a side effect of importing the web app. Use a
persistent Python deployment for the API/index and retain Vercel for the
existing frontend unless deployment testing demonstrates the current
multi-service setup can reliably package and persist the backend artifacts.

This design supports Systems A/B/C without claiming RAG is better in advance.
The three primary arms alone cannot isolate every component in System C, so the
experiment plan includes focused ablations for hybrid retrieval, evidence
filtering, citation validation, and uncertainty handling.
