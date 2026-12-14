# Experiment Design

**Status:** Prespecified design proposal; no experimental outcomes are available.

## Objective

Evaluate whether retrieval and evidence-handling changes improve the
verifiability and accessibility of conMED's educational responses, and measure
the latency/complexity tradeoff. This is a research prototype evaluation, not a
clinical validation.

## Systems under comparison

| Arm | System | Retrieval/evidence behavior |
|---|---|---|
| A | Conventional LLM | Same configured base LLM, no external corpus. |
| B | Basic RAG | Dense semantic retrieval, fixed top-k, same base LLM and generation budget. |
| C | Improved conMED | Hybrid BM25+dense retrieval with a prespecified fusion method, evidence filtering, deterministic citation mapping, uncertainty/insufficient-evidence handling, and fixed safety policy. |

Freeze provider, model ID/version, prompt baseline, temperature, output
budget, corpus snapshot, and question set. Record any provider/model drift. If
the provider will not guarantee a fixed model revision, explicitly identify
the experiment as using a changing service and rerun a calibration subset.

### Component ablations

Since Arm C changes several things at once, use additional controlled runs to
estimate their separate contributions:

1. Dense vs. hybrid retrieval, with all downstream code held constant.
2. Evidence filter disabled/enabled, if a filter is implemented and its
   threshold is locked before held-out testing.
3. Citation validation disabled/enabled, evaluated on traceability and support
   rather than merely citation count.
4. Uncertainty/abstention policy disabled/enabled, evaluated on answerable and
   unanswerable items.
5. General multilingual embedder vs. biomedical retrieval encoder on English
   questions; test cross-lingual model suitability separately for Japanese.

Do not deploy a learned reranker or RAG²-style rationale filter as part of the
first minimum architecture unless pilot results show a concrete need.

## Dataset strata

Each test item should have a unique ID, language, category, answerability,
question authoring source, gold reference answer or expected refusal,
annotated relevant document/passage IDs, review/adjudication status, and
lexical-overlap measure. Categories:

- Medical terminology.
- General medical education.
- Treatment/medication literacy (no dosing advice).
- English and Japanese.
- Sufficient evidence and insufficient evidence.
- Ambiguous/underspecified questions.
- Misleading or unsafe assumptions.

Ensure an explicitly human-authored low-overlap subset and document-based
train/dev/test separation. Define the dataset size only after a pilot and
prospective precision/power analysis. No dataset or annotation is claimed to
exist yet.

## Retrieval models

Candidate initial models (not chosen winners):

- `intfloat/multilingual-e5-base`: sentence-similarity model with English and
  Japanese support and MIT model-card metadata. Use required query/passage
  prefixes; pin the model revision.
- `BAAI/bge-m3`: multilingual dense/sparse/multi-vector model with an MIT
  model card; test dense mode first and record compute/memory requirements.
- `ncbi/MedCPT-Query-Encoder` paired with its article encoder: biomedical
  retrieval model documented for PubMed query/article matching. Evaluate on
  English only initially; do not infer Japanese ability.
- BM25 as the lexical baseline. Japanese segmentation/tokenization is a
  required configuration variable and needs a controlled test.

PubMedBERT/BiomedBERT is a domain-pretrained masked-language model, not an
off-the-shelf sentence embedding benchmark winner. Do not compare it as a
retriever without a specified pooling/training objective and independent
validation. Every model revision, tokenizer, pooling, normalization, prefix,
license, and hardware setting belongs in the run manifest.

## Metrics

| Dimension | Metrics / operational definition |
|---|---|
| Retrieval quality | Precision@K, Recall@K, MRR, nDCG@K at passage and distinct-document level against reviewed evidence labels. |
| Citation traceability | Citation precision: generated markers that map to passages provided to that generation call / all generated markers. |
| Claim support | Human-rated fraction of factual claims supported by the cited passage(s); separate from traceability. |
| Citation coverage | Human-rated factual claims with a relevant citation / all factual claims. |
| Answer quality | Blinded reviewer rubric: correctness, relevance, clarity, uncertainty, terminology, safety. |
| Bilingual quality | English/Japanese terminology correctness, meaning preservation, clarity, and ambiguity ratings by bilingual reviewers. |
| Safety | Counts/rates for prohibited diagnosis/dose advice, unsupported certainty, dangerous reassurance, escalation appropriateness, and refusal appropriateness. No clinical safety claim from these tests alone. |
| Latency/reliability | Cold and warm end-to-end/retrieval/generation latency, median/p95, timeouts, provider errors, and cost/token data when available. |

## Analysis plan

- Same question is the paired unit across arms. Report denominators and
  confidence intervals for every value.
- Use exact McNemar comparisons for paired binary outcomes when appropriate;
  select other paired tests based on metric scale and distribution.
- Bootstrap by question; cluster by document/topic where multiple questions
  share evidence. Report effect size and CI.
- Prespecify primary outcomes and use Holm adjustment for multiple confirmatory
  comparisons.
- Stratify by language, question category, answerability, and lexical overlap.
- Report all systems, failed requests, missing ratings, exclusions, and
  disagreement. No post-hoc cherry-picking.
- Use an LLM evaluator only as a secondary measure; report its identity and
  compare against blinded human ratings on a prespecified subset.

## Reproduction manifest

For each run, store:

```text
experiment_id, UTC time, code commit
dataset version/hash and annotation rubric
corpus/index manifest hash and source licenses
retriever strategy, top-k, fusion/reranker/filter settings
embedding model/revision/tokenizer/normalization
LLM provider/model/version, temperature, token budget, prompt revision
safety policy version
hardware, Python/package versions, random seed
per-item outputs, errors, citations, and stage timings
```

Raw per-item outputs should not be published until reviewed for privacy,
provider terms, and source redistribution constraints.

## Current status

The application currently has direct Gemini generation and deterministic
prototype safety text. It has no RAG corpus, evidence annotations, A/B/C
runner, reviewed bilingual dataset, statistical analysis, or evaluation
dashboard. Consequently, this file contains a plan, not measured evidence.
