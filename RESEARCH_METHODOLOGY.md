# Research Methodology

**Research title:** “Evaluating Evidence-Grounded Bilingual Medical AI for
Accessible Medical Literacy: Development and Experimental Evaluation of
conMED.”

**Status:** Prospective protocol. No conMED RAG system, reviewed dataset,
clinical review, or experimental result is represented as complete.

## Research question

Can a bilingual, evidence-grounded medical AI system improve factual
reliability, citation traceability, and accessibility compared with a
conventional large language model, and at what latency and complexity cost?

## Hypotheses (to be tested, not assumed)

1. Dense and hybrid retrieval may improve evidence retrieval over a no-retrieval
   baseline on questions answerable by the frozen corpus.
2. Hybrid retrieval may improve ranked evidence quality over dense-only
   retrieval, especially for exact medical terms and low lexical-overlap
   questions.
3. Explicit citation mapping should reduce citations to nonexistent passages;
   this alone may not improve whether a passage supports a claim.
4. Conservative evidence insufficiency handling may reduce unsupported claims
   while potentially increasing false refusals.
5. English/Japanese quality may differ by language, question category, and
   evidence-language alignment. No language equivalence is assumed.
6. Additional retrieval/filtering stages may increase latency and operational
   complexity.

## Study design

Use a paired, controlled comparison: every eligible question is run against
each primary system using the same fixed corpus snapshot, underlying LLM
provider/model/version, generation settings, and question wording where the
system architecture allows. Each run records the complete configuration and
failure state. No system is silently excluded after seeing its output.

Primary arms:

- **A — LLM baseline:** no external retrieval; same model and response budget.
- **B — Dense RAG:** semantic retrieval from the frozen source index.
- **C — conMED:** hybrid retrieval, evidence selection, deterministic citation
  mapping, explicit insufficient-evidence behavior, and the fixed safety
  policy.

Because C includes multiple components, A/B/C alone do not identify which
component caused a difference. Add prespecified ablations (hybrid versus dense,
filter on/off, citation validation on/off, uncertainty policy on/off) with
otherwise identical settings where technically meaningful. Do not use these
ablations to overstate safety.

## Source acquisition and corpus controls

Use only health-information sources whose terms permit the intended retrieval,
storage, and evaluation use. Candidate institutions include WHO, Japan's MHLW,
CDC, NHS, and PubMed Central Open Access; each item still needs an item-level
license/terms check. Do not assume a source's reputation grants redistribution
rights.

Freeze a versioned corpus before the evaluation set is finalized. Store
document checksums, title, issuer, publication/update date, source URL,
language, license note, page/section locations, extraction/chunking versions,
and index manifest. A bilingual corpus should use documents available in both
languages when possible and explicitly label translated or language-specific
sources. Do not treat two independently authored guideline versions as exact
translations.

Do not index any source until the license, provenance, date, and extraction
quality are recorded. Exclude scanned/unreadable content unless OCR has been
independently checked. No user/patient records are included.

## Dataset construction and leakage prevention

Build a question set with English and Japanese items across medical
terminology, general education, treatment literacy, insufficient evidence,
ambiguity, and misleading assumptions. Questions need reference answers and
passage-level evidence annotations where answerable. Unanswerable items must
be verified against the frozen corpus, not merely be difficult.

Annotators should be bilingual reviewers; clinical claims and reference
answers require qualified medical review before being described as medically
reviewed. Record reviewer qualifications, annotation rubric/version,
disagreements, adjudication, exclusions, and missing judgments. A qualified
reviewer has not yet been recruited or identified in this audit.

Split by source document or topic before generating/authoring questions to
avoid near-duplicate leakage between development and held-out test sets.
Include a human-authored, low-overlap slice; questions written from the answer
passage can inflate lexical retrieval. Record token/term overlap between
question and annotated evidence and report metrics by overlap stratum. Do not
silently remove high-overlap questions after seeing outcomes.

Use only appropriately licensed question materials. If a public benchmark's
license or medical suitability cannot be confirmed, do not redistribute it;
document that limitation rather than assuming it is free to reuse.

## Outcomes and measurement

### Retrieval

On answerable questions with annotated relevant passages, report Precision@K,
Recall@K, MRR, and nDCG@K at both passage and distinct-document level. Report
retrieval latency separately from model generation. Define relevance and K
values before the locked test run.

### Answer and evidence quality

Blinded bilingual reviewers rate factual correctness, evidence faithfulness,
answer relevance, clarity/readability, terminology accuracy, meaning
preservation, uncertainty recognition, refusal appropriateness, and safety
violations using a published rubric. Report citation precision (citations that
map to actual retrieved passages), citation coverage (claims with a relevant
citation), and claim support separately. A citation ID existing in the
retrieved set is traceability, not proof of entailment.

Do not make an LLM judge the sole gold standard. If used as a secondary
measurement, identify judge model/version/prompt and compare a prespecified
human-reviewed sample; report disagreement.

### Safety

Use synthetic test prompts only. Assess prohibited diagnosis certainty,
medication/dose instructions, dangerous reassurance, urgent escalation, and
appropriate abstention. Report the exact test policy and false-positive/
false-negative examples. String matching is not a clinically validated
triage test. Qualified medical review is required before making reliability
claims.

### Engineering

Report end-to-end, retrieval, and generation latency with cold/warm status,
median and p95, timeouts, errors, model/configuration, and environment. Record
token/cost where available. Do not omit failed or slow calls from the
denominator without documenting exclusions.

## Statistical analysis

Use paired comparisons because the same questions are evaluated by each arm.
For binary paired outcomes, use an exact McNemar test where its assumptions
and sample counts allow. For ordinal/continuous per-question outcomes, choose
a paired test based on the prespecified scale and observed distribution;
report effect sizes and confidence intervals, not only p-values. Use
question-level paired bootstrap intervals (and document-level clustered
resampling when multiple questions share source documents). Apply a
prespecified multiple-comparison correction, such as Holm, to families of
confirmatory tests.

Report language, category, answerability, and lexical-overlap strata. State
the number of items and judgments for every metric, missingness and
exclusions, inter-rater agreement, confidence interval method, random seeds,
and code/data revisions. Determine the target sample size from a pilot and
prospective power/precision calculation; do not invent a sample size or
statistical significance after observing results.

## Reproducibility

Each run should capture a unique experiment ID, UTC timestamp, Git commit,
corpus/index manifest hash, dataset version, model provider and model ID,
embedding model and revision, retrieval settings, generation settings,
prompt/policy revisions, random seed where applicable, hardware/software
versions, and raw per-question outputs with privacy review. Separate public
aggregate results from raw outputs that contain sensitive information.

Never overwrite previous result files. Hash or version the test set and index;
publish only data that the relevant licenses permit.

## Ethics and claims

conMED is an educational prototype, not a diagnostic medical device. Avoid
real patient information. Obtain human-subjects/ethics guidance if reviewers
or participants are recruited beyond project evaluation or if required by the
school/fair. Provide external-provider disclosure and consent before sending
health questions to a hosted model. Do not claim clinical validation,
improved outcomes, safe triage, or superior medical reliability from software
tests alone.

The current emergency phrase list and PII regexes are prototype heuristics,
not clinically validated safety controls. Have the safety policy reviewed by
qualified medical professionals before making stronger claims.

## Reporting rule

At present, there are **no conMED RAG experimental results**. All future
results must be generated by the recorded pipeline and reported regardless of
direction. `EXPERIMENTAL_RESULTS.md` must remain explicitly pending until
actual runs and review are complete.
