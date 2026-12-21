---
sidebar_position: 1
title: How loci uses mem-core
---

# How loci uses mem-core

loci is a **thin transport wrapper only**. Every tool body is argument
handling plus a call into the `mem_core` functional API — `wiring`,
`LocalSearch`, `Storer`, `RelationalStore` — with no business logic in the
tool bodies: no math, no SQL, no hashing. The memory library stays free of
protocol concerns; the dependency is one-way.

```mermaid
flowchart LR
    A["AI client<br/>(Claude, editor, any MCP app)"] <-->|"MCP over stdio"| B["loci<br/>(fastmcp server)"]
    B --> C["tool bodies:<br/>arg handling + formatting"]
    C -->|"wiring.build_provider /<br/>wiring.build_store"| D["mem-core adapters<br/>(RelationalStore, vec index, FTS5)"]
    C -->|"LocalSearch +<br/>RRFFusionPolicy"| E["mem-core retrieval<br/>(two legs, RRF, explanation)"]
    C -->|"Storer.ingest"| F["mem-core write path<br/>(chunk, topic, embed, append)"]
    D --> G[("SQLite (canonical)<br/>+ Lance (vectors)")]
    style A fill:#e8f0fe,stroke:#2160fd,color:#111
    style B fill:#fdeae4,stroke:#f13e1b,color:#111
    style G fill:#fff,stroke:#2160fd,color:#111
```

## Which layer each tool touches

From
[`src/loci/server.py`](https://github.com/CuriosityBiz/loci/blob/03350cc6265c9560769389d02b57ff16fe5cffb3/src/loci/server.py):

| Tool | mem-core layer |
| --- | --- |
| `loci_status` | `RelationalStore` — constructed, `counts()` read, closed. |
| `loci_recall` | `wiring.build_provider` + store cache → `LocalSearch` with `RRFFusionPolicy` → `search()` returns hits + explanation. |
| `loci_save` | Wraps content in one `VerbatimRecord` → `Storer.ingest()` (chunk, embed, append, idempotent). |
| `loci_fetch` | `RelationalStore.find_memory`, or `find_supersedes_history` when `history: true`. |

## The store cache

A process-level LRU cache (default **8** entries, `store_cache_max` in
mem-core settings) keeps `(store, vector index, lexical index)` tuples keyed
by `(db_path, dim)`, so a long-lived MCP server process doesn't rebuild
indexes on every call. Cached objects are never closed after use —
`close()` on them is a no-op so they stay reusable across calls.

## The name

*Method of loci*: the classical mnemonic technique of walking through
familiar places to find what you stored. Fitting, for a tool whose whole job
is handing your stored memories to AI clients — see
[mem-core](/projects/mem-core).
