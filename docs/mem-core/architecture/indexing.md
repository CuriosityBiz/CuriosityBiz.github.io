---
sidebar_position: 2
title: Indexing
---

# Indexing: how the two legs stay in sync

Both legs must see exactly what SQLite sees. Sources:
[`src/mem_core/vector/sqlite_vec_index.py`](https://github.com/CuriosityBiz/mem-core/blob/c427bc54dfca270a0b4a8b2d3aaadaf2a02550ad/src/mem_core/vector/sqlite_vec_index.py),
[`src/mem_core/lexical/fts5_index.py`](https://github.com/CuriosityBiz/mem-core/blob/c427bc54dfca270a0b4a8b2d3aaadaf2a02550ad/src/mem_core/lexical/fts5_index.py),
[`src/mem_core/lexical/lancedb_lexical.py`](https://github.com/CuriosityBiz/mem-core/blob/c427bc54dfca270a0b4a8b2d3aaadaf2a02550ad/src/mem_core/lexical/lancedb_lexical.py).

## Vector leg: store × engine

The vector **store** (`vector_index.store`) and the vector **engine**
(`vector_index.backend`) are independent axes:

- **`store: sqlite` (shipped default).** The vec0 `memories_vec` table IS the
  store of record — search reads it directly and the default needs no
  `lancedb` extra.
- **`store: lance` (opt-in).** The Lance table is the store of record and
  the default sqlite-vec engine keeps a **derived mirror** in vec0: the write
  order is Lance first, then vec0; `synchronize()` reconciles vec0 *from*
  the Lance table, and rows Lance does not carry are dropped from vec0 (the
  mirror follows the source). To detect external writes, the adapter caches
  SQLite's `PRAGMA data_version` and re-reads it to decide when a reconcile
  is needed.

## Lexical leg: FTS5 contentless with triggers

The default lexical engine is SQLite FTS5 in **external content** mode
(`content='memories'`, `content_rowid='rowid'`) — the index stores no text,
it points back at the `memories` row. Three `AFTER` triggers (`_ai`, `_au`,
`_ad`) keep it in sync **transactionally**: any insert/update/delete the
store performs is immediately reflected in search results, with no explicit
index call.

## Opt-in lexical leg: Lance native FTS

The opt-in lexical engine is LanceDB's native full-text index over the
`content` column of the shared Lance table, configured toward FTS5's
tokenizer defaults — the parity choices:

| setting | value | why |
| --- | --- | --- |
| `base_tokenizer` | `simple` | closest native equivalent of FTS5's `unicode61` |
| `stem` | `false` | FTS5 does not stem |
| `remove_stop_words` | `false` | FTS5 does not remove stop words |
| `ascii_folding` | `true` | unicode61 folds diacritics by default |
| `lower_case` | `true` | FTS5 lower-cases |

Measured parity: mean top-k Jaccard@5 vs FTS5 of **0.9583 with folding on**
vs 0.8750 with it off, on the fixture corpus. Query normalization reuses
`fts5_escape` as the single token normalizer, adapted to Lance's grammar as
`SHOULD` clauses — never raw quoted strings, which Lance would treat as
phrase queries.

## The consistency story

```mermaid
flowchart LR
    W["write: append + index_memory"] --> V0["store: sqlite (default)<br/>vec0 memories_vec<br/>store of record — no extra"]
    W --> L["store: lance (opt-in)<br/>Lance table (vectors + content)<br/>store of record"]
    L -- "derive: synchronize()" --> V0M["vec0 mirror (sqlite-vec)"]
    W -- "AFTER triggers" --> F5["FTS5 (external content)<br/>default lexical engine"]
    L -- "native FTS index<br/>(recreated on overwrite)" --> LF["Lance native FTS (opt-in)"]
    V0 --> S["both legs agree with<br/>canonical SQLite"]
    V0M --> S
    F5 --> S
    LF --> S
    style L fill:#fdeae4,stroke:#f13e1b,color:#111
    style V0 fill:#e8f0fe,stroke:#2160fd,color:#111
    style V0M fill:#e8f0fe,stroke:#2160fd,color:#111
    style F5 fill:#e8f0fe,stroke:#2160fd,color:#111
    style LF fill:#fff,stroke:#f13e1b,color:#111
```

A store switch is copy-first in both directions (union fill from whichever
store holds rows the other does not carry), so a switch never loses a vector;
only a dim change refuses until `mem-core re-embed` completes. Under the
Lance store, at startup and before searches the Lance table reconciles
against canonical SQLite (text and scope metadata re-read; vectors are copied from
the existing Lance table, never from SQLite) — measured at ≈150–160 ms per
cycle at ~5k rows. A LanceDB `mode="overwrite"` republish drops every
index, so the FTS index is recreated on every overwrite via a hook, and
`search` ensures the index exists before querying as a safety net. Pinned
as best-effort on a local filesystem — not a supported multi-writer
contract.
