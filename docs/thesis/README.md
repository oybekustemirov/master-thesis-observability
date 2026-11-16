# Thesis text — working folder

Official structure (Положение §3.1.2) → file map. Chapters are assembled from the existing
documents, not retyped. Status as of 2026-11-16.

| # | File | Content | Source | Target pp | Status |
|---|---|---|---|---|---|
| — | (title page, task sheet, abbreviations) | official templates | university | 3 | title page done; task sheet from university |
| — | `00-summary-en.md` / `00-summary-uz.md` | English summary in text; Uzbek summary = mandatory appendix | all chapters | 1–2 each | done |
| 0 | `01-introduction.md` | relevance, problem, object/subject, aim, objectives, hypotheses, methods, novelty, value, scope | `thesis-plan.md` §1, §7, advisor notes | 2–3 | done |
| 1 | `02-literature-review.md` | state of the art, gap, author's place | `chapter2-literature-review.md`, `references.bib` | 10–12 | done |
| 2 | `03-methodology-architecture.md` | requirements, four mechanisms, system architecture, harness, validity | `event-generation-approaches.md`, `implementation-environment.md`, `experiment-harness.md`, `code-tour.md` | 14–16 | done |
| 3 | `04-experimental-results.md` | 175 cells, faults, C2, decision table | `empirical_comparison_results.md`, `fault-matrix-results.md` | 12–14 | done |
| 4 | `05-credit-process.md` | application: queue vs work, one traced case, limits | `credit-process-observability.md` | 8–10 | done |
| — | `06-conclusions.md` | numbered conclusions per objective | — | 1–2 | done |
| — | bibliography, appendices | `references.bib`; configs, listings, screenshots (≤40 pp) | repo | — | done |

Main part must be **≥3 sections and ≥30 pages** (Times New Roman 14, 1.15 spacing ≈ 330 words/page,
so ≥ ~10,000 words across Ch.1–4). Wording rules: F8 = "test payment requests"; F5 and the hybrid-
latency prediction were refuted; credit figures are model outputs (35.5 % queue, 1.9 % staff, 5,000
applications, 40,127 events), never "a real bank"; no raw data from any real bank.

## Additional rules found in the regulation (2026-11-16)
* Sources should be **no older than 10 years** (2016+); earlier ones need a stated justification (note added to Ch.1).
* In-text references and the bibliography follow **APA 7**; convert `[@key]` to (Author, year) at build time.
* The **aim must not be phrased as "to study/investigate"**; objectives are the steps to reach it (done).
* Conclusions start on a new page and are divided into numbered points (done).
* English summary sits in the text; **Uzbek summary is a mandatory appendix**; the authorship/publication statement is a separate sheet after the summary.
* Presentation: at least 12 slides on the ITPU template.

## Status 2026-11-16 (complete draft)
All chapters, summaries, acknowledgments (suggested text), bibliography (58 sources, APA 7) and annexes A–C are
written. Credit-process figures were re-checked against the database on 2026-11-16.

Outputs in this folder:
* `Master_Thesis_Ustemirov_draft_v4.docx` / `.pdf` — 77 pages; main part (Ch.1–4) 37 pages; TOC and lists
  updated by Word. Rebuild with `build/make.sh` (docx-js, then Word via `cscript` for TOC, page count, PDF).
* `Approbation_Paper_Ustemirov.docx` / `.pdf` — 5-page paper (`approbation-paper.md`; `PAPER=1 node build/build-thesis.js ...`).
* `Defence_Slides_Ustemirov.pptx` / `.pdf` — 22 slides on the ITPU template (`build/build-slides.py`).
* `defence-speech-and-qa.md` — speech per slide and 17 likely questions.
* Figures: `figures/make_figures.py`.

Still with the author: task sheet (university), signature and date, the AI-disclosure wording and the
open-archive choice on the statement sheet, the final wording of the acknowledgments, the advisor's review,
and choosing where the approbation paper is submitted.
