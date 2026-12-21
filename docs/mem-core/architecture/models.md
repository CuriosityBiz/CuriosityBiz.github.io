---
sidebar_position: 4
title: Models
---

# Models

The model landscape mem-core uses and evaluated. Short page — the detail
lives in the repo.

## Embedding models

The retrieval embedding model is **configuration, not a pin**: a preset
table names model id, dim, token window, and query prefix, and switching is
reconfigure + re-embed (see [Embedding providers](/projects/mem-core/architecture/embedding-providers)).
Phase 0 measured four candidates — all-MiniLM-L6-v2, snowflake-arctic-embed-m,
mxbai-embed-large-v1 (current default), embeddinggemma-300m — and found
rankings indistinguishable at n=61 while the **token window** mattered more
than the model choice: short windows truncate (FTS compensates), long
windows complement. The pin decision is deferred to a held-out QA set.

## The eval judge (read-only, opt-in)

The evaluation harness has one deliberate LLM use: a **judge** for
generation-style slices, and it is strictly opt-in — `make_judge()`
defaults to the offline deterministic `FakeJudge`; a real `LLMJudge`
requires an explicit `base_url`; judge calls are network operations. The
judge prompt template is frozen in `eval/judge.py`. Per
[`eval/RESULTS.md`](https://github.com/CuriosityBiz/mem-core/blob/c427bc54dfca270a0b4a8b2d3aaadaf2a02550ad/eval/RESULTS.md)
(segment 2.5.1, 2026-11-26), the judge was **pinned to `glm-5.3`** (not a
flash variant) for reproducible free-text grading — the mechanical
recall@k / MRR scoring runs with no judge at all.

## No LLM in the write path

The rule holds across the model landscape: whatever models we use, none of
them writes memory. Ingest is chunking + embedding + append. The only
optional LLM is the eval judge above, and it reads — it never writes.

For the full evidence record — every measurement behind the model choices
above — read
[`eval/RESULTS.md`](https://github.com/CuriosityBiz/mem-core/blob/c427bc54dfca270a0b4a8b2d3aaadaf2a02550ad/eval/RESULTS.md)
on GitHub.
