---
sidebar_position: 1
title: Vector store
---

# Vector store (the Lance table)

The Lance table is the **vector store of record** — the only place stored
vectors live. Source of truth for the design:
[`src/mem_core/vector/lancedb_index.py`](https://github.com/CuriosityBiz/mem-core/blob/c427bc54dfca270a0b4a8b2d3aaadaf2a02550ad/src/mem_core/vector/lancedb_index.py).

## One table, both legs

A single local Lance table (default `<db>.lancedb`, table `memories`, bound
to one canonical SQLite database) carries:

- the **vector column** — the only stored copy of every embedding
  (single-copy doctrine; SQLite keeps no embedding blob since migration
  005), and
- the **`content` column** — the verbatim text the opt-in Lance native FTS
  lexical leg indexes.

So when the Lance backend is selected, *both* retrieval legs read the same
table. Local directory only; remote database URIs are not supported.

## Schema keys and versioning

The table carries metadata keys for self-description and recovery:
`mem-core.canonical_source` (which SQLite database owns it),
`mem-core.vector_fingerprint`, and `mem-core.embedding_dim`. Every operation
checks table versions, including across processes.

## Corruption recovery

Recovery is the single-copy doctrine working backwards:

```mermaid
flowchart TD
    O["open table"] --> FP{"fingerprint / canonical source<br/>match SQLite?"}
    FP -- "yes" --> OK["reconcile and serve"]
    FP -- "no / table lost" --> STALE["republish canonical snapshot<br/>(text + metadata from SQLite,<br/>vectors copied from existing Lance)"]
    STALE --> MISSING{"memory with no vector?"}
    MISSING -- "yes" --> INVIS["not vector-visible;<br/>reconciliation logs the count"]
    INVIS --> RE["mem-core re-embed<br/>regenerates vectors from content"]
    MISSING -- "no" --> OK
    style O fill:#e8f0fe,stroke:#2160fd,color:#111
    style RE fill:#fdeae4,stroke:#f13e1b,color:#111
    style INVIS fill:#fff,stroke:#f13e1b,color:#111
```

Vectors are **regenerated from content, never copied from SQLite** — a lost
table loses the stored vectors and `mem-core re-embed` rebuilds them.

## Fragment compaction

Every fast-path `merge_insert` write becomes its own Lance fragment. Past a
threshold (default **100** fragments — the engine's own warning point,
`vector_index.lancedb_compact_fragments`), `table.optimize()` compacts
them. The measured story: 121 fragments → 71.5 ms flat search at 2k rows,
vs 2.6 ms after optimize; optimize itself costs ~8–30 ms at personal scale.
`optimize()` preserves the native FTS and ANN indices, and concurrent
readers are safe (readers re-open per search; a probe of continuous reads
during optimize showed zero errors).

## Flat default, IVF_PQ opt-in

Default search is **exact flat** (`lancedb_ann: "none"`) — no vector index,
bit-identity parity with sqlite-vec. `ivf_pq` is a quality-gated opt-in:
enable it only with a recall-vs-flat bench row behind it; equivalence is
then **measured recall, never bit-identity**. Honesty note from the config:
on lancedb 0.42.1, `nprobes` had no measurable effect (recall within build
jitter for nprobes 1–256 at 1k rows) — the measured recall-vs-flat number is
the gate, not a knob to tune.
