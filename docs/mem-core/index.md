---
sidebar_position: 0
title: mem-core
---

# mem-core

**A memory web for your AI tools. Local, open source, cross-platform.**

## Purpose

AI assistants forget everything between sessions. mem-core exists to give them
**persistent memory** so they can develop a reliable understanding of context —
avoid hallucinations during their work, and know exactly what they don't know.

Two failure modes it pushes against:

- **Summarizing systems** let an LLM decide what to remember. The reasoning
  behind decisions gets thrown away.
- **Flat vector stores** put everything in one index — no sense of time, no
  structure, no way to tell a current fact from a stale one.

mem-core keeps raw conversation text **verbatim**, links memories with typed
strands, files every memory under a topic, and treats freshness — knowing what
you no longer know — as the frontier worth building.

## Design in brief

Everything below is the measured design ([full design doc](https://github.com/CuriosityBiz/mem-core/blob/dc070660ffd9908c0ff9d7877aea4ed6ab7695ac/docs/design.md)), not a wishlist:

- **Verbatim first.** No LLM is involved when a memory is written. The write
  path — the *Storer* (the "loom") — chunks verbatim, assigns a topic, embeds,
  and appends. Nothing is summarized away.
- **SQLite is canonical.** One SQLite file (WAL mode) holds the canonical
  memories, topics, and strands. Stored embeddings live in one place — the
  **store of record** — with a single copy that regenerates from text and
  never copies: the vec0 SQLite table by default, or a derived Lance table on
  `store: lance`.
- **Hybrid retrieval.** Vector kNN plus lexical BM25, fused with **RRF**
  (constant 61, the literature default, used as-is). Ranks, not scores — the
  legs' scales never need calibration. Default engines are sqlite-vec + FTS5;
  LanceDB native kNN + full-text over the same Lance table is an equal, opt-in
  backend.
- **Flat corpus + topic taxonomy.** Every memory has a topic (product word:
  *spool*), with optional category/sub-category — organization, not routing.
  Memories are linked with typed **strands**: `near`, `caused`, `supersedes`.
- **Inspectable.** Every recall returns an explanation record: embedder id,
  both leg lists, the fused order. Retrieval explains itself.
- **Local by default.** No cloud calls are required; your data stays on your
  machine.
- **Exportable anywhere.** The `Exchange` port snapshots memories as canonical
  NDJSON envelopes so memories can outlive machines and formats. Vectors never
  travel in the envelope: an export with `with_vectors=True` refuses with a
  typed `ExchangeError` (a fresh install re-embeds).

### Why hybrid, and why nothing fancier

The original design proposed spatial retrieval — rooms, walks, "retrieval as a
walk." Before building it, the team built an evaluation harness first
(Phase 0): 78 real sessions exported into a 229-chunk corpus, 68 QA pairs,
paired bootstraps, six rounds of external adversarial review. Verdicts:

- **Hybrid vector + full-text beats vector-only** (significant on MRR). For
  short-window embedders the lexical leg compensates for truncated vectors;
  for long-window models the lift is genuine complementarity.
- **Routing showed no gain in any tested configuration** — so retrieval is one
  flat index.
- **Cross-encoder rerank** reordered results with zero net benefit at real
  cost — cut on cost.

The spatial machinery was built, benchmarked, and cut. The evidence trail is
kept in `eval/RESULTS.md`; the old design is preserved in the archive. The
embedding model remains **configuration, not a pin** — switching models is
reconfigure + re-embed.

## How it works

Write path and read path, in one picture:

```mermaid
flowchart TB
    subgraph WRITE["Write path"]
        CONV["conversation"] --> STORER["Storer<br/>('the loom')"]
        STORER --> CHUNK["chunk verbatim"]
        CHUNK --> TOPIC["assign topic"]
        TOPIC --> EMB["embed"]
        EMB --> APPEND["append"]
        APPEND --> SQLITE["SQLite<br/>canonical text<br/>+ metadata (WAL)"]
        APPEND --> VEC["vectors: vec0 table by default;<br/>Lance table on store: lance<br/>one store of record, single copy"]
    end
    subgraph READ["Read path"]
        Q["query"] --> KNN["vector kNN leg<br/>(sqlite-vec default,<br/>Lance opt-in)"]
        Q --> BM25["lexical BM25 leg"]
        KNN --> RRF["RRF fuse<br/>(k=61)"]
        BM25 --> RRF
        RRF --> TOPK["top-k<br/>+ explanation record"]
    end

    style SQLITE fill:#e8f0fe,stroke:#2160fd,color:#111
    style VEC fill:#e8f0fe,stroke:#2160fd,color:#111
    style RRF fill:#fdeae4,stroke:#f13e1b,color:#111
```

Two legs, rank fusion, no routing step, no rerank by default (a `Reranker`
port exists as an optional adapter — it failed its Phase-0 gate, but the port
costs one ABC).

Store and engine are chosen independently — the all-SQLite default keeps
stored vectors in the vec0 table with no LanceDB dependency, and the Lance
store is opt-in ([vector store](/projects/mem-core/architecture/vector-store)).

The implementation is a Python reference library (`src/mem_core/`: storer,
recall, fusion, storage, sync (clusters), wiring — no UI or transport
dependencies) with a thin CLI (`mem-core ingest | recall | status | export |
import | sync | re-embed`) used by hooks. The design is ports-and-adapters throughout, so a planned Rust port
would be a mechanical translation of interfaces, not a redesign.

## The docs

Read in this order:

- [Quick start](/projects/mem-core/quick-start) — install, ingest, recall, and
  source-code deep-dive pointers.
- [Design](/projects/mem-core/design) — the design story, with diagrams: storage
  split, retrieval flow, migrations, the eval-gated culture.
- [Dev philosophy](/projects/mem-core/dev-philosophy) — measure then decide,
  honest limits, ports-first, single-copy doctrine.
- [Architecture](/projects/mem-core/architecture/vector-store) — the vector
  store, indexing, embedding providers, models, and the [protocols](/projects/mem-core/architecture/protocols),
  subsystem by subsystem.
- [Pitch deck](/projects/mem-core/deck) — the whole story in ten scroll-driven
  slides: the problem, the solution, sharing, and the numbers behind it.

## Status

- **v0.1.** Phase 0 evaluation complete (2026-10-19); Phase 1 & 2 landed
  (2026-12).
- The store × engine matrix has landed on `main` (PR #24): the all-SQLite
  store is the shipped default (vec0 is the store of record, no extra
  dependency), the Lance store and LanceDB engines are opt-in, and a store
  switch never loses a vector. sqlite-vec + FTS5 remain the permanent default
  engines.
- **Cluster sync has landed on `main`** (PR #19, merged as `dc07066`): a
  *cluster* is a shared git repository — one Markdown file per memory — so
  a group of related memories stays in step between machines. The repo tree
  is **layout v2**: `cluster.json`, then `topic → category → sub-category →
  memory`, where a memory may sit at the topic level or at any depth below
  it and a level appears only when the memory carries it; the file name is
  the memory id (`<64 hex>.md`). `strands/`, `occurrences/` and
  `judgments/` sit beside the topics — strands and judgments travel with
  the cluster.
  `mem-core sync <cluster>` runs one cycle — pull, judge (off by default),
  push — with counts-only reports and no LLM in the path; vectors never
  travel in the repo, so every member embeds the memories it pulls with its
  own model. Deletion is final, without tombstones: a deleted memory file
  IS the delete order — the file name names the memory — so a memory absent
  from the cluster after a pull is forgotten on every member, and git
  history is the record of what was deleted and when.
- The MCP server lives in its own repo: **[loci](/projects/loci)**.
- **Planned:** a repository split into `memory-core` (the library) and
  `memory-connectors` (protocol adapters); a Tauri desktop app with a
  retrieval inspector; and the eventual Rust port.

Prior art worth knowing: MemPalace popularized the palace metaphor, verbatim
storage, and tiered loading for AI memory.
