---
sidebar_position: 1
title: Quick start
---

# Quick start

Run loci, connect an AI client, recall a memory. Steps below follow the
repo ([github.com/CuriosityBiz/loci](https://github.com/CuriosityBiz/loci),
tip `03350cc6265c9560769389d02b57ff16fe5cffb3`): the package is
`loci` 0.1.0, Python ≥ 3.14, Apache-2.0, built on `fastmcp` and `mem-core`
(deps from its `pyproject.toml`).

## Install

loci builds against a local checkout of mem-core — its `pyproject.toml`
resolves the `mem-core` dependency from a sibling directory
(`[tool.uv.sources] mem-core = { path = "../tantu" }`; clone mem-core next
to loci under that path, or adjust the source to your checkout):

```sh
git clone https://github.com/CuriosityBiz/mem-core.git
git clone https://github.com/CuriosityBiz/loci.git
cd loci
uv sync --extra lancedb        # lancedb extra is required by mem-core under every engine
```

## Run the MCP server

The `loci` entry point (`loci.server:main`) starts the fastmcp server over
**stdio**:

```sh
uv run loci
```

## Connect an MCP client

Point any MCP-capable client at the server over stdio — the client spawns
`uv run loci` (or the installed `loci` command) as its MCP process. No
arguments are needed; every tool takes the store path (`db`, default
`mem-core.db`) per call, so one server can serve any store.

## The tools

Four thin tools, from
[`src/loci/server.py`](https://github.com/CuriosityBiz/loci/blob/03350cc6265c9560769389d02b57ff16fe5cffb3/src/loci/server.py),
one line each:

| Tool | What it does |
| --- | --- |
| `loci_status` | Memory store statistics (counts + path). |
| `loci_recall` | Hybrid retrieval — vector + lexical legs, RRF fusion — with optional project scope and event/transaction-time filters. |
| `loci_save` | Ingest a single piece of content (verbatim, through the Storer); returns the new memory ids. |
| `loci_fetch` | Retrieve full content by memory id, optionally with `supersedes` history. |

For how these tools map onto mem-core's layers — and why there is no
business logic here — see
[How loci uses mem-core](/projects/loci/architecture/how-it-uses-mem-core).
