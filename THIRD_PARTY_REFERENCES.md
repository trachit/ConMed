# Third-Party References and Attribution

Research and repository inspection recorded on 2026-12-14. Repository source
trees were inspected at the immutable commit IDs below. No implementation code
has been copied from these projects into conMED.

## Required repository references

| Project | Inspected revision | License status | Use in conMED |
|---|---|---|---|
| [prischab/medguide-rag](https://github.com/prischab/medguide-rag) | [`9985bea`](https://github.com/prischab/medguide-rag/tree/9985bea9c9b652e5cd08059d8c081073654e8e2f) | No `LICENSE` file in the inspected repository tree; GitHub license endpoint returned 404. Treat as **all rights reserved / permission required**. | Architecture inspiration only: a separate ingest/index pipeline, page-aware PDF provenance, a shared retrieval/generation core, and explicit refusal evaluation. Do not copy code. |
| [gzxiong/MedRAG](https://github.com/gzxiong/MedRAG) | [`7599a72`](https://github.com/gzxiong/MedRAG/tree/7599a728a28789fd601728c08d313b1148051f41) | Repository includes an NCBI Public Domain Notice. Its software is stated to be a U.S. Government work; retain the requested citation if reusing material. Corpus files, pretrained models, and dependencies have separate terms and are not presumed to share this license. | Research/evaluation inspiration: compare corpus and retriever families, hold LLM settings constant, and report benchmark limitations. No code copied. |
| [RajivPraveen/healthcare-rag](https://github.com/RajivPraveen/healthcare-rag) | [`4069abc`](https://github.com/RajivPraveen/healthcare-rag/tree/4069abc96cea68e73b62ee5682ee91a115cff8e9) | No `LICENSE` file in the inspected tree; GitHub license endpoint returned 404. Treat as **all rights reserved / permission required**. | Architecture inspiration only: provider-independent modules, hybrid retrieval, deterministic citation mapping, and evaluation stratified by lexical overlap. Do not copy code or its reported results. |
| [dmis-lab/RAG2](https://github.com/dmis-lab/RAG2) | [`ffad066`](https://github.com/dmis-lab/RAG2/tree/ffad0665e08f2841ab4a247776ccbb985020bea6) | No repository-level `LICENSE` file in the inspected tree; GitHub license endpoint returned 404. Treat repository code as **all rights reserved / permission required**. Check separate terms for models, datasets, and dependencies before any use. | Research inspiration only: query reformulation, evidence filtering, retrieval diversity, and the published evaluation questions. Do not reproduce its unavailable training data/model or copy code. |

Repository license status is not a license grant for papers, datasets, PDFs,
model weights, or dependencies. Those must be checked independently before
download, indexing, redistribution, or publication.

## Model and research references considered

| Reference | Verified information | Planned treatment |
|---|---|---|
| [BAAI/bge-m3 model card](https://huggingface.co/BAAI/bge-m3) and [M3-Embedding paper](https://arxiv.org/abs/2402.03216) | Model card labels the weights MIT-licensed and describes multilingual dense, sparse, and multi-vector retrieval; supports long inputs. | Candidate for a measured multilingual retrieval arm, not a preselected winner. Pin model revision and audit transitive software/data terms. |
| [intfloat/multilingual-e5-base model card](https://huggingface.co/intfloat/multilingual-e5-base) | Hugging Face model metadata labels it MIT and includes Japanese and English language tags; it is a sentence-similarity/retrieval model. | Candidate general multilingual sentence-embedding baseline. Follow the model card's query/passage formatting. Benchmark on conMED documents before selection. |
| [NCBI MedCPT](https://github.com/ncbi/MedCPT) and [MedCPT Query Encoder card](https://huggingface.co/ncbi/MedCPT-Query-Encoder) | Query and article encoders were trained for biomedical retrieval on PubMed query/article data; the model card identifies its weights as public domain. The documented examples and training domain are PubMed/English. | Candidate biomedical retrieval arm for English questions only unless bilingual performance is independently established. Do not treat PubMedBERT initialization as evidence of Japanese capability. |
| [Microsoft BiomedBERT model card](https://huggingface.co/microsoft/BiomedNLP-BiomedBERT-base-uncased-abstract-fulltext) and [Gu et al. (2020)](https://arxiv.org/abs/2007.15779) | MIT model card; model is a masked-language-model pretrained on PubMed abstracts and PMC full text, not by itself a validated sentence-retrieval encoder. | Do not use raw BiomedBERT/PubMedBERT pooled outputs as if they were retrieval-tuned sentence embeddings. Any adapted pooling/fine-tuning requires a separately specified and evaluated experiment. |
| [S-PubMedBert-MS-MARCO model card](https://huggingface.co/pritamdeka/S-PubMedBert-MS-MARCO) | Sentence-Transformers model tuned on MS MARCO; card identifies CC BY-NC 2.0. | Do not include in a generally reusable or potentially commercial configuration without rights review; if considered for noncommercial research, preserve attribution and evaluate independently. |
| [Xiong et al., MIRAGE / MedRAG (ACL 2024 Findings)](https://aclanthology.org/2024.findings-acl.372/) | DOI: `10.18653/v1/2024.findings-acl.372`. Benchmark reports experiments across medical QA datasets, retrievers, corpora, and LLMs. | Cite as related work and use its design lessons; do not compare conMED scores directly unless benchmark, protocol, and evaluation conditions match. |
| [Sohn et al., RAG² (NAACL 2025)](https://aclanthology.org/2025.naacl-long.635/) | DOI: `10.18653/v1/2025.naacl-long.635`. Published approach uses rationale queries, balanced corpora, and a learned evidence filter. Its repository says full corpora and exact trained filter checkpoint are unavailable. | Discuss as advanced related work. Do not claim reproduction or adopt rationale/filtering stages until data, compute, and safety value are justified. |
| [Gao et al., ALCE (EMNLP 2023)](https://aclanthology.org/2023.emnlp-main.398/) | DOI: `10.18653/v1/2023.emnlp-main.398`. Studies answer correctness and citation quality as distinct evaluation dimensions. | Inform citation evaluation; distinguish “citation points to retrieved text” from “text supports the claim.” |

## Attribution policy

1. Keep this file current when adding a model, corpus, library, dataset, or
   borrowed implementation idea.
2. Record exact versions/revisions, license text or license URL, retrieval date,
   and any required citation.
3. Do not redistribute a source document or model artifact unless its terms
   permit redistribution.
4. Do not use a model's published benchmark score as a conMED result.
5. Request permission or choose an explicitly licensed alternative before
   adapting code from a repository with no license.
