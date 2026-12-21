---
sidebar_position: 1
title: Quick start
---

# Quick start

Five minutes from clone to hybrid recall. Commands below are the real CLI
(`src/mem_cli/cli.py`); install commands are quoted from the repo README
("Choose a retrieval backend").

## Install

The default install is **all-SQLite** and needs no extra: vectors live in
the vec0 `memories_vec` table inside the canonical SQLite file
(`vector_index.store: sqlite` is the store of record). The `lancedb` extra
is required only when you opt into the Lance store or the Lance engines
(`store: lance` — the single copy of vectors moves to a Lance table).

In a checkout (with [uv](https://docs.astral.sh/uv/)):

```sh
git clone https://github.com/CuriosityBiz/mem-core.git
cd mem-core
uv sync            # all-sqlite default, no extra
uv sync --extra lancedb   # only for the Lance store / Lance engines
```

For an installed package:

```sh
pip install 'mem-core-mem'            # all-sqlite default
pip install 'mem-core-mem[lancedb]'   # Lance store / Lance engines
```

A missing extra on the Lance path is an explicit configuration error, never
a silent fallback. In a checkout, invoke the CLI through uv so the
dependency sticks: `uv run --extra lancedb mem-core ...` on the Lance cells
(plain `uv run mem-core ...` on the default).

## Init a store, ingest, recall

There is no separate init step — the first command creates the store (a
SQLite file, default `mem-core.db` in the working directory; its
`.lancedb` sibling directory appears only when you opt into the Lance
store). Real commands (default install; add `--extra lancedb` on the
Lance cells):

```sh
# ingest a JSONL/JSON transcript (verbatim chunks, embedded, appended)
uv run mem-core ingest session.jsonl --project orion

# hybrid recall: vector + lexical, RRF-fused
uv run mem-core recall "why did we change session auth?" -p orion --explain

# store stats (counts + db path)
uv run mem-core status --db mem-core.db

# re-embed after switching the embedding preset
uv run mem-core re-embed --db mem-core.db
```

Useful flags, from the CLI itself: `ingest` takes `--db`, `--provider`
(`config` or `fake`), `--project/-p`; `recall` adds `-k`, `--explain/-e`,
and event/transaction-time filters `--as-of` / `--as-known-at` (ISO-8601).
Re-ingesting the same transcript is a no-op — content-derived
idempotency keys dedupe replays.

`--explain` prints the retrieval explanation: embedder id, fused order,
and both legs' rank maps — the same explanation record the design page
describes.

## Deep-dive: the source is the documentation

The owner's rule: the detailed documentation of each subsystem is the
source code on GitHub. Start reading at the current tip:

- [`src/mem_core/search.py`](https://github.com/CuriosityBiz/mem-core/blob/c427bc54dfca270a0b4a8b2d3aaadaf2a02550ad/src/mem_core/search.py) — `LocalSearch`: the two-leg retrieval, per-leg 2× top-k, explanation records
- [`src/mem_core/wiring.py`](https://github.com/CuriosityBiz/mem-core/blob/c427bc54dfca270a0b4a8b2d3aaadaf2a02550ad/src/mem_core/wiring.py) — adapter construction shared by every transport (CLI, MCP, tests)
- [`src/mem_core/storer.py`](https://github.com/CuriosityBiz/mem-core/blob/c427bc54dfca270a0b4a8b2d3aaadaf2a02550ad/src/mem_core/storer.py) — the write path ("the loom"): chunk, topic, embed, append
- [`src/mem_core/vector/`](https://github.com/CuriosityBiz/mem-core/blob/c80c292a58ec8596b4e5b5aecc5f436c4619fce7/src/mem_core/vector/) — the vec0 store of record (default), the LanceDB index, and the storage adapters behind the `VectorStorage` port
- [`src/mem_core/lexical/`](https://github.com/CuriosityBiz/mem-core/blob/c427bc54dfca270a0b4a8b2d3aaadaf2a02550ad/src/mem_core/lexical/) — FTS5 contentless index and Lance native FTS
- [`src/mem_core/fusion/`](https://github.com/CuriosityBiz/mem-core/blob/c427bc54dfca270a0b4a8b2d3aaadaf2a02550ad/src/mem_core/fusion/) — RRF fusion (k=61, deterministic tie-breaks)
- [`src/mem_core/storage/`](https://github.com/CuriosityBiz/mem-core/blob/c427bc54dfca270a0b4a8b2d3aaadaf2a02550ad/src/mem_core/storage/) — `RelationalStore` (canonical SQLite) and numbered migrations
- [`src/mem_cli/cli.py`](https://github.com/CuriosityBiz/mem-core/blob/c427bc54dfca270a0b4a8b2d3aaadaf2a02550ad/src/mem_cli/cli.py) — the thin typer CLI

To use it from an AI client instead of the shell, see
[loci quick start](/projects/loci/quick-start).
