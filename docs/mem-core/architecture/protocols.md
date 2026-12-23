---
sidebar_position: 5
title: Protocols
---

# Protocols (the port layer)

Every engine in mem-core sits behind a runtime-checkable `Protocol`. The module
[`src/mem_core/ports.py`](https://github.com/CuriosityBiz/mem-core/blob/c80c292a58ec8596b4e5b5aecc5f436c4619fce7/src/mem_core/ports.py)
is the library's contract surface: it carries **zero engine imports** (its own
docstring says so), concrete adapters are optional extras picked at runtime,
and every port method is `async def` — sync engines wrap via
`asyncio.to_thread`. Design source: `design.md §6`. All ports below are marked
`@runtime_checkable`, so an adapter's fitness is checkable at runtime with
plain structural typing — no inheritance, no import of the engine.

## The eleven ports

One row per port, sourced from the docstrings at
[`src/mem_core/ports.py`](https://github.com/CuriosityBiz/mem-core/blob/c80c292a58ec8596b4e5b5aecc5f436c4619fce7/src/mem_core/ports.py)
(`c80c292a` = `main` tip, the squash commit of merged
[PR #24](https://github.com/CuriosityBiz/mem-core/pull/24)). The `VectorStorage`
port is the newest: it shipped via PR #24 (merged on `main`) and is described
here as current shipped truth.

| Port | Role (from its docstring) |
| --- | --- |
| `EmbeddingProvider` | Embedding model interface — one model pinned per run. `embed` / `embed_query` (model query prompt applied where required), `model_id`, `dim`, `window_tokens`. |
| `MemoryStore` | Relational memory store — project-scoped, idempotent writes. One SQLite database (vec0, FTS5, migration-1 schema): `append` (idempotent via `ON CONFLICT(idempotency_key) DO NOTHING`), `search_vectors`, `search_lexical`, `find_memory`, `upsert_room` (compatibility, drives nothing). |
| `LexicalIndex` | Lexical search index interface (FTS5 today). `search` — BM25 match, project-scoped. Decoupled from the store so alternative indexing backends swap in without touching store code. |
| `VectorIndex` | Vector search index interface. `search` — KNN similarity, project-scoped. `sqlite_vec` is the default engine; LanceDB (flat search, optional IVF_PQ) is the opt-in retrieval backend. |
| `VectorStorage` *(shipped via [PR #24](https://github.com/CuriosityBiz/mem-core/pull/24))* | **Vector store of record — where the stored vectors live.** Separate from `VectorIndex`: the index is the *engine* that answers a search; the storage is the *store* that owns the copy never rebuilt from something else. Adapters: `Vec0Storage` (vec0 `memories_vec`) and `LanceStorage` (the shared Lance table) — stores are interchangeable. Methods: `has_vectors`, `declared_dim`, `read_vectors`, `write_vectors` (never overwrites an id that already carries one — the store of record wins; `replace_all` rebuilds), `vector_ids`, `recreate_for_dim` (re-embed path), `has_scope_columns`. |
| `FusionPolicy` | Rank fusion policy interface (RRF today). `fuse` — combines ranked sub-lists into one fused ranking with an explanation record. Never silently re-weights — always rank-based. |
| `QueryPreProcessor` | Query pre-processing interface. `process` — applies per-model query prefixes and other normalization before the query reaches the embedding provider. |
| `Reranker` | Cross-encoder reranker interface. **Optional** — the port exists but no default adapter ships (cut, Phase 0); a caller that requires one must provide it explicitly. `rerank` + `model_id`. |
| `SessionSource` | Input adapter interface — normalizes sessions into verbatim records. Sources are adapters because input formats churn faster than the store does; the pi exporter is the first. `records`. |
| `Classifier` | Topic classifier interface — refinement, never strands. Provenance-derived assignment is the default (always on); the classifier refines category/sub-category but never strands a memory without a topic. No LLM by default. `classify`. |
| `Exchange` | Export/import/sync interface (`design.md §12`). `export` (NDJSON snapshot stream, vectors excluded by default; `with_vectors=True` is refused with a typed error), `import_` (merge by content-derived idempotency key — cannot duplicate), `sync` (push/pull with a remote). Adapters: file (reference), git, S3. |

## How a backend plugs in

Four seams, all visible in the repo at the
[main tip](https://github.com/CuriosityBiz/mem-core/blob/c80c292a58ec8596b4e5b5aecc5f436c4619fce7/src/mem_core/ports.py):

1. **Structural typing.** A backend implements the Protocol's methods; nothing
   inherits from `ports.py` and `ports.py` imports no engine. `@runtime_checkable`
   means conformance can be asserted at runtime.
2. **A factory branch.** `wiring.build_store` / the vector factory
   (`build_vector_index`) read the config and construct the chosen adapter at
   runtime — concrete adapters are optional extras (`lancedb`), not hard
   dependencies.
3. **A config row with validation.** Each switch is a settings field with
   typed validation: e.g. `vector_index.backend` is
   `Literal["sqlite_vec", "lancedb"]`, `lancedb_ann` is
   `Literal["none", "ivf_pq"]`, and impossible combinations are rejected with
   typed errors (pinned in `tests/mem_core/test_wiring.py`).
4. **Parity tests.** A new backend must answer *identically* on the shared
   surface. `tests/mem_core/vector/test_backend_parity.py` runs behavioral
   parity (empty stores, KNN scores and limits, scope-before-top-k, dimension
   mismatch refused, idempotent upsert) over the configured SQLite and real
   LanceDB indexes.

### The lived example: the store-engine matrix

The `VectorStorage` port (PR #24) is the newest proof. Two stores —
`Vec0Storage` (the vec0 `memories_vec` table) and `LanceStorage` (the shared
Lance table) — now hold the single copy of vectors behind one port, while the
engines read and write through it. Every shipped combination is a matrix cell
in `tests/mem_core/vector/test_store_matrix.py`:

| Cell | Store | Vector engine | Lexical engine |
| --- | --- | --- | --- |
| A | `lance` | `sqlite_vec` | `fts5` |
| B | `lance` | `lancedb` | `lancedb` |
| C | `lance` | `sqlite_vec` | `lancedb` |
| D | `lance` | `lancedb` | `fts5` |
| E | `sqlite` | `sqlite_vec` | `fts5` (the shipped default — needs no extra) |

Cells A–D need the `lancedb` extra; F/G/H are rejected by the config matrix.
The parity surface is the vector leg: with flat exact search on every engine,
the ranked `memory_id` list must be identical across cells.

**The pay-off: a switch never loses a vector.** The port's copy discipline
(plan 2026-12-21 §3.4): a store switch copies *first* and never overwrites —
`write_vectors` inserts only the ids the store does not carry, so the store of
record wins; a width mismatch refuses with the re-embed contract; every write
is one transaction on the store's own connection. The matrix tests pin exactly
that: union fills ids missing from Lance, never overwrite Lance vectors, a
dim-mismatched switch refuses with a typed error, and a
vec0→Lance→vec0 round trip keeps every vector.

## Sharing — the `Exchange` port

The `Exchange` port is how memories leave one store and land in another —
never as a live database file. It is the export / import_ / sync trio of
[`design.md §12`](https://github.com/CuriosityBiz/mem-core/blob/dc070660ffd9908c0ff9d7877aea4ed6ab7695ac/docs/design.md),
implemented in
[`src/mem_core/exchange.py`](https://github.com/CuriosityBiz/mem-core/blob/dc070660ffd9908c0ff9d7877aea4ed6ab7695ac/src/mem_core/exchange.py)
(`dc07066` = `main` tip, the squash commit of merged
[PR #19](https://github.com/CuriosityBiz/mem-core/pull/19)), with adapters
for file (the reference), git, and S3:

- **`export`** writes the canonical `mem-core-export/1` NDJSON envelope:
  one JSON header line, then sorted records — one per memory, carrying its
  `key` (the sha256 of its content), topic, category/sub-category, provenance
  and project — plus topic, strand and occurrence records. **Vectors never
  travel**: `with_vectors=True` is refused with a typed `ExchangeError`; the
  header instead carries the embedding model/dim/window, and a fresh install
  re-embeds from the intact content.
- **`import_`** is a merge by content-derived idempotency key — every record's
  `key` is verified against `sha256(content)` (exchange data is untrusted
  input), duplicates land through `ON CONFLICT DO NOTHING`, so re-importing a
  file cannot duplicate a memory. A model/dim mismatch raises
  `ExchangeModelMismatchError`, which routes into the existing re-embed
  machinery.
- **`sync`** is push/pull with a remote — and the sharing half has landed as
  **cluster sync over git** (PR #19, `design.md §13`): one git repo per
  cluster of related memories, layout v2 paths
  (`<topic>[/<category>[/<sub-category>]]/<memory_id>.md`), deletion without
  tombstones — a deleted memory file **is** the delete order, and git history
  is the undo. Strands and judgments travel alongside; no LLM runs anywhere
  in the path (the judge is opt-in, off by default), and the export guard
  holds anything that looks like a secret from the push.

## The port seams in one picture

```mermaid
flowchart LR
    subgraph INGEST["Ingest — verbatim write path"]
        SRC["SessionSource<br/>(verbatim records)"] --> CLS["Classifier<br/>(topic refinement)"]
        CLS --> ST["Storer — the loom<br/>(chunk, topic, embed, append)"]
        ST --> MS["MemoryStore<br/>(SQLite: canonical text + metadata)"]
        ST --> VS["VectorStorage<br/>(single copy of vectors:<br/>vec0 or Lance store)"]
    end
    subgraph RECALL["Recall — hybrid retrieval"]
        Q["query"] --> QPP["QueryPreProcessor<br/>(query prefix)"]
        QPP --> EP["EmbeddingProvider<br/>(embed_query)"]
        EP --> VI["VectorIndex<br/>(kNN leg)"]
        EP --> LI["LexicalIndex<br/>(BM25 leg)"]
        VI --> FP["FusionPolicy<br/>(RRF fuse)"]
        LI --> FP
        FP --> H["top-k hits<br/>+ explanation record"]
    end
    subgraph SHARE["Sharing"]
        EX["Exchange<br/>(export / import_ / sync)"] --- MS
        RR["Reranker<br/>(optional, caller-supplied)"] -.-> H
    end
    style INGEST fill:#eaf0ff,stroke:#2160fd,color:#1b1f23
    style RECALL fill:#fdeae5,stroke:#f13e1b,color:#1b1f23
    style SHARE fill:#f9f9f9,stroke:#c9ced6,color:#1b1f23
    style VS fill:#fff,stroke:#2160fd,color:#111
    style MS fill:#fff,stroke:#2160fd,color:#111
    style EX fill:#fff,stroke:#2160fd,color:#111
```

Write path: a `SessionSource` yields verbatim records, the `Classifier`
refines the topic, and the Storer appends through `MemoryStore` (canonical) and
`VectorStorage` (the single vector copy). Read path: the query is preprocessed,
embedded through `EmbeddingProvider`, searched on both legs
(`VectorIndex` + `LexicalIndex`), and fused by `FusionPolicy` — with the
optional, caller-supplied `Reranker` behind its port. Sharing goes through
`Exchange` — vectors never travel in the envelope.
