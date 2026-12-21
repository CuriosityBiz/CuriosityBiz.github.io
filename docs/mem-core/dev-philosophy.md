---
sidebar_position: 3
title: Dev philosophy
---

# Dev philosophy

What we believe when we build mem-core. Extracted from the measured design
([docs/design.md §2 and §8](https://github.com/CuriosityBiz/mem-core/blob/c427bc54dfca270a0b4a8b2d3aaadaf2a02550ad/docs/design.md))
and the code.

## Measure, then decide

We built the evaluation harness **before** the product. Features enter as
measured layers and survive keep/cut gates — or they die with their evidence
recorded:

- **Routing** (steering queries into clusters): tested across four placement
  families, rooms-routed swept r = 1–14, against both baselines — no gain
  anywhere. Cut.
- **Cross-encoder rerank**: top-3 changed in 65/68 questions, 8 gold gains vs
  8 losses — net zero — for 1.2 GB and ~0.4 s/query. Cut on cost. The
  `Reranker` port stays; the adapter is gone.
- **Semantic chunking**: decided on a 5.4× token-cost gate, its quality leg
  disclosed as truncation-confounded (semantic chunks: median 4,322 tokens,
  97.6% over the 512-token window). Turn-based chunking won.

Every "no gain" is "no gain **at this resolution**" — we keep the numbers,
not the confidence.

## Honest limits, recorded once

We write our limits down and keep them in front of us
([design.md §8](https://github.com/CuriosityBiz/mem-core/blob/c427bc54dfca270a0b4a8b2d3aaadaf2a02550ad/docs/design.md)):

- n = 61 scorable pairs; CI half-width ±9–12 points — effects below ~10
  points are invisible.
- Single user, single project family, English code-prose corpora.
- No LLM in the harness — answer quality never evaluated; recall is the
  proxy.
- The QA corpus stays local (git-ignored); the findings doc that drove these
  decisions is deliberately uncommitted.

## Ports first, engines behind them

The core is **ports-and-adapters**: ten `Protocol` classes in
[`src/mem_core/ports.py`](https://github.com/CuriosityBiz/mem-core/blob/c427bc54dfca270a0b4a8b2d3aaadaf2a02550ad/src/mem_core/ports.py)
define the whole contract surface, every method `async` (sync engines wrap
via `asyncio.to_thread`). Concrete adapters are extras picked at runtime.
The module carries zero engine imports — swapping the embedding engine or
the retrieval backend is an adapter change, never a rewrite.

## No LLM in the write path

Nothing is summarized away. When a memory is written, the Storer chunks
verbatim, assigns a provenance-derived topic, embeds, and appends — pure
functions plus storage. LLMs appear nowhere in the write path; the only
optional LLM anywhere is the eval harness's opt-in judge (see
[Models](/projects/mem-core/architecture/models)).

## Bit-identity discipline

When two indexes claim to be equivalent, we require **bit-identical
recall**, not "similar" results: sqlite-vec matched exact scan and Lance
**flat** search hit-for-hit (and ran ~200× / ~3× faster than the reference
scans). The discipline has teeth: bit-identity holds for flat Lance only —
an ANN index (`ivf_pq`) is a **quality-gated opt-in** whose equivalence is
measured recall, never bit-identity. If we can't prove equality, we don't
claim it.

## Single-copy doctrine

Stored vectors are derived data. They live in exactly one place — the
**store of record** — and **regenerate from text** when lost
(`mem-core re-embed`), never copied from a second source. No blob columns
in SQLite's `memories` rows, and never two truths: under the default
all-SQLite store the vec0 `memories_vec` table *is* the store of record;
under the opt-in Lance store the Lance table is, and the default engine's
vec0 mirror is derived from it and healed from it. Two copies of the same
vector is a bug.

## Counts, not contents

Status surfaces report **counts** — memories, topics, strands — plus the
store path. Both the CLI (`mem-core status`) and the MCP tool
(`loci_status`) follow this: cheap, private, and enough to know the store is
alive. Content moves only through recall and fetch.
