---
sidebar_position: 0
title: loci
---

# loci

**An MCP server for [mem-core](/projects/mem-core) — one intended implementation
of the mem-core connector layer.**

Named for the *method of loci*: a mnemonic walk through familiar places to
find what you stored. Fitting, for a tool whose whole job is handing your
stored memories to AI clients.

## What it is

loci is an MCP server (fastmcp, stdio) over the mem-core functional API. It is
a **thin transport wrapper only**: every tool body is argument handling plus a
call into `mem_core` (`wiring`, `LocalSearch`, `Storer`, `RelationalStore`).
No business logic lives here — no math, no SQL, no hashing in tool bodies.

In mem-core's target architecture, the memory library is meant to stay free of
protocol concerns, while a `memory-connectors` layer owns the MCP/A2A servers
and client adapters. loci is one intended implementation of that connector
idea: it consumes the core library, and the dependency is one-way. **A2A
support is planned, not built** — today loci speaks MCP.

## The tools

Four thin tools, all accepting optional `db`, `provider`, and `project`
parameters:

| Tool | What it does |
| --- | --- |
| `loci_status` | Memory store statistics (counts + path). |
| `loci_recall` | Hybrid retrieval — vector + lexical legs, RRF fusion — with an explanation record. |
| `loci_save` | Ingest a single piece of content (verbatim, through the Storer). |
| `loci_fetch` | Retrieve full content by memory id. |

## The docs

- [Quick start](/projects/loci/quick-start) — install, run the MCP server,
  connect a client, the tool list.
- [How loci uses mem-core](/projects/loci/architecture/how-it-uses-mem-core) — the thin-wrapper
  architecture, layer by layer, with a diagram.

A small process-level LRU cache (max 8 entries) keeps `(store, vector index,
lexical index)` tuples warm so long-lived MCP server processes don't rebuild
indexes on every call.

## Status

- v0.1.0. Python ≥ 3.14, Apache-2.0, built on `fastmcp` and `mem-core`.
- The `loci` command starts the stdio MCP server.
- **Planned:** grow into the connector layer described above (more clients,
  A2A) as mem-core's core/library split lands.