---
sidebar_position: 2
title: Design
---

# Design

The design story of mem-core, as measured — not as wished. The full design
document lives in the repo
([docs/design.md](https://github.com/CuriosityBiz/mem-core/blob/c427bc54dfca270a0b4a8b2d3aaadaf2a02550ad/docs/design.md));
this page retells the parts that shape the product.

## Purpose

AI assistants forget everything between sessions. mem-core gives them
**persistent memory**: raw conversation text stored **verbatim**, linked with
typed strands, filed under topics, and recalled by measured hybrid search —
so an agent can build a reliable understanding of context, avoid
hallucinations, and know exactly what it doesn't know.

## The local-first bet

mem-core is **local by default**. No cloud calls are required; your data
stays on your machine. The whole store is one SQLite file plus one local
Lance directory you can back up, copy, or delete. Nothing in the design
depends on a network being available.

## Storage: SQLite canonical, Lance holds the vectors

SQLite is canonical for text and metadata. One SQLite file (WAL mode) holds
the verbatim memories, topics, and strands. Stored embeddings live **only**
in a derived Lance table — the **single-copy** rule: vectors are derived
data, regenerated from text, never a second source of truth.

```mermaid
flowchart TB
    subgraph SQLITE["SQLite (canonical, WAL)"]
        M["memories<br/>verbatim content + metadata"]
        T["topics"]
        S["strands"]
        F["memories_fts (FTS5, external content)"]
    end
    subgraph LANCE["Lance table (derived)"]
        V["vector column<br/>the only stored copy"]
        C["content column<br/>feeds the lexical leg"]
    end
    M -- "republish: text + metadata<br/>(vectors copied from Lance, never SQLite)" --> LANCE
    V -- "derive mirror" --> VEC["vec0 (sqlite-vec)<br/>default vector engine"]
    C -- "indexed by" --> LF["Lance native FTS<br/>(opt-in lexical engine)"]
    style SQLITE fill:#e8f0fe,stroke:#2160fd,color:#111
    style LANCE fill:#fdeae4,stroke:#f13e1b,color:#111
    style VEC fill:#fff,stroke:#2160fd,color:#111
    style LF fill:#fff,stroke:#f13e1b,color:#111
```

Migration 005 dropped the `embedding` blob from SQLite — a lost Lance table
loses the stored vectors, and `mem-core re-embed` regenerates them from
content. Canonical memory with no vector is simply not vector-visible until
then.

## Hybrid retrieval: two legs and an RRF fuse

Every recall runs two legs and fuses ranks — never scores:

```mermaid
flowchart LR
    Q["query"] --> P["apply query prefix<br/>(per-model, from config)"]
    P --> E["embed via EmbeddingProvider"]
    E --> VL["vector leg: exact kNN<br/>sqlite-vec default / Lance opt-in<br/>fetch 2× top-k"]
    Q --> LL["lexical leg: BM25<br/>FTS5 default / Lance native FTS opt-in<br/>fetch 2× top-k"]
    VL --> RRF["RRF fuse, k=61<br/>rank-based; ties: best rank,<br/>then memory_id"]
    LL --> RRF
    RRF --> X["top-k hits<br/>+ ExplanationRecord"]
    style Q fill:#e8f0fe,stroke:#2160fd,color:#111
    style RRF fill:#fdeae4,stroke:#f13e1b,color:#111
    style X fill:#fff,stroke:#2160fd,color:#111
```

- **RRF constant 61** — the literature default, used as-is. Ranks, not
  scores: the legs' scales never need calibration.
- **Each leg fetches 2× top-k** before fusion, so the fused list isn't
  starved by one leg's misses.
- **Deterministic tie-breaks**: fused order sorts by score, then best rank,
  then `memory_id` — same query, same answer, every time.
- **The explanation record** names the embedder, both leg lists, both rank
  maps, and the fused order. Retrieval explains itself.

The legs are engine-swappable by config: the default engines are
**sqlite-vec + FTS5**; setting both `vector_index.backend` and
`lexical_index.backend` to `lancedb` runs both legs on the single Lance table
(the pair must move together — validated at config load).

## Migrations: numbered SQL, atomic rebuilds

Schema changes are **numbered SQL files** (`001`–`005` in
`src/mem_core/storage/migrations/`) applied in order. Rebuild-style
migrations (002, 005) are atomic: foreign keys off, `BEGIN IMMEDIATE`,
create/copy/swap/commit, foreign keys back on — a crash leaves the old
table intact. Old migrations stay untouched as history; fresh installs run
the full chain.

## Eval-gated decisions

Every load-bearing design choice here was **measured first**. Phase 0 built
the evaluation harness before the product: 78 real sessions exported into a
229-chunk corpus, 68 QA pairs, paired bootstraps, six rounds of external
adversarial review. Verdicts that shaped this design:

- **Hybrid beats vector-only** — recall@3 0.5137 → 0.5902, MRR 0.5328 →
  0.6284 on the scorable-61 subset.
- **Routing showed no gain in any tested configuration** — retrieval is one
  flat index.
- **Cross-encoder rerank** reordered results with zero net benefit at real
  cost — cut.

The full evidence trail is
[`eval/RESULTS.md`](https://github.com/CuriosityBiz/mem-core/blob/c427bc54dfca270a0b4a8b2d3aaadaf2a02550ad/eval/RESULTS.md)
(append-only). More on how we decide: [Dev philosophy](/projects/mem-core/dev-philosophy).
