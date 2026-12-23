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
| `loci_save` | Ingest a single piece of content (verbatim, through the Storer), with optional `topic`, `category` and `subcategory`. |
| `loci_fetch` | Retrieve full content by memory id. |

Landed 2026-12-23 (loci PR #4 `b5bd781`, mem-core PR #26 `8bfe6f6`):
`loci_save` accepts optional `topic`, `category` and `subcategory`. The agent
saving a memory names a topic — and a category when useful — at save time;
the taxonomy stub in mem-core never calls a model, and provenance derivation
and "uncategorized" stay the fallbacks. An empty or blank topic falls back to
the project slug ("uncategorized" if that folds away), and topics are
slug-folded (≤60 chars, layout slugify) so the stored topic, the recall
header and the cluster folder always agree; categories and sub-categories are
stripped, never empty strings, and a sub-category without a category is
dropped (folder-depth rule). Ids are content hashes, so an identical re-save
returns the same id and keeps the first topic and category — taxonomy is a
first-save decision; there is no rename path. In the cluster repo,
layout-v2 paths are `topic → category → sub-category → <memory_id>.md`, with
unset levels absent.

## Skills

Three skills teach an agent to use the tools: background and rules of use
(`loci`), explicit "save this" requests (`loci-store`, including the
near-duplicate check before every save), and explicit look-ups (`loci-recall`,
including how to read the `cos=`, `topic` and `created_at` fields). They
follow the Agent Skills specification and install for any compatible agent:

```bash
DISABLE_TELEMETRY=1 npx skills add CuriosityBiz/loci --skill loci --skill loci-store --skill loci-recall -g -a pi -y
```

## The pi extension: a memory loop without being asked

`extensions/orca-loci-memory` (merged in PR #3) is a pi extension that gives
every pi session a loci memory loop without the model being asked to manage
memory. Background hooks capture and save memories from real sessions:

- **Briefing.** On the first prompt of a session the extension recalls the
  session's nearest memories and injects them once as a hidden message — at
  most four items, 1200 characters.
- **Capture.** When the agent settles idle, after enough new text and a
  minimum interval, a configured extractor model reads the session transcript
  and pulls out durable learnings; each candidate passes a cosine
  near-duplicate check (0.90) before it is queued on disk and saved to loci
  through a private stdio connection.
- **Secret gate.** Every `loci_save` in a hooked session passes a gate:
  content matching a secret pattern is blocked, saves over 4000 characters
  are refused, and the gate fails closed. Extractor candidates pass the same
  gate before they reach the queue.
- **Queue and shutdown flush.** Learnings land in `pending.jsonl` first and
  are flushed to loci from there, so a crash or SIGKILL loses nothing
  already queued — the next session start drains it.
- **Toggles.** `LOCI_MEMORY_HOOKS` selects `all`, `brief`, `extract` or
  `off` (default `all` for tui and rpc sessions, `off` for headless ones);
  the `/loci-memory` session command switches modes, and the choice persists
  in `config.json` — an `off` stays off for later sessions.

## The docs

- [Quick start](/projects/loci/quick-start) — install, run the MCP server,
  connect a client, the tool list.
- [How loci uses mem-core](/projects/loci/architecture/how-it-uses-mem-core) — the thin-wrapper
  architecture, layer by layer, with a diagram, plus where the pi memory
  extension sits in those layers.

A small process-level LRU cache (max 8 entries) keeps `(store, vector index,
lexical index)` tuples warm so long-lived MCP server processes don't rebuild
indexes on every call.

## Status

- v0.1.0. Python ≥ 3.14, Apache-2.0, built on `fastmcp` and `mem-core`.
- The `loci` command starts the stdio MCP server.
- The pi memory extension and the three skills landed in PR #3 (merged as
  `982a976`).
- **Planned:** grow into the connector layer described above (more clients,
  A2A) as mem-core's core/library split lands.