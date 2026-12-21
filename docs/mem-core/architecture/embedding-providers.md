---
sidebar_position: 3
title: Embedding providers
---

# Embedding providers

Embeddings sit behind the `EmbeddingProvider` port
([`src/mem_core/ports.py`](https://github.com/CuriosityBiz/mem-core/blob/c427bc54dfca270a0b4a8b2d3aaadaf2a02550ad/src/mem_core/ports.py)):
`embed` (documents), `embed_query` (queries, with the model's query prompt),
`model_id`, `dim`, `window_tokens`. Switching models is reconfigure +
re-embed, never a code change.

## Presets

The named preset table ships in
[`src/mem_core/settings.yaml`](https://github.com/CuriosityBiz/mem-core/blob/c427bc54dfca270a0b4a8b2d3aaadaf2a02550ad/src/mem_core/settings.yaml)
(`active_preset: mxbai`). Values below are quoted from that file:

| preset | model_id | dim | window_tokens | engine |
| --- | --- | --- | --- | --- |
| **mxbai** (active) | `mixedbread-ai/mxbai-embed-large-v1` | 1024 | 512 | sentence-transformers |
| minilm | `sentence-transformers/all-MiniLM-L6-v2` | 384 | 256 | sentence-transformers |
| arctic | `snowflake/snowflake-arctic-embed-m` | 768 | 512 | sentence-transformers |
| gemma | `google/embeddinggemma-300m` | 768 | 2048 | sentence-transformers |
| lemonade-embed | `Qwen3-Embedding-0.6B-GGUF` | 1024 | 32768 | OpenAI-compatible endpoint (`http://127.0.0.1:13305`) |
| embeddinggemma-2 | `embeddinggemma-2-GGUF-UD-Q4_K_XL` | 768 | 8192 | OpenAI-compatible endpoint (`http://127.0.0.1:13305`) |

## Query prefixes

The **query prefix is part of the model config**, per-model. The engines
apply none themselves on a plain encode call — the harness prepends it.
Getting this wrong is not cosmetic: prefix starvation cost arctic **44
points of recall** (0.0515 → 0.4975 like-for-like). Documents embed
unprefixed; queries embed prefixed.

## Batching is mandatory: the 58.8 GB lesson

Padding-to-longest-input makes unbatched corpus embeds explode — an
unbatched corpus embed **peaked 58.8 GB RSS and was OOM-killed** (measured
2026-10-18, under the then-fastembed engine). The provider embeds in fixed
batches of **32** (`batch_size` in settings.yaml) regardless of model or
engine.

## Engines

- **sentence-transformers 6.1.0** (PyTorch), in-process — swapped in for the
  Phase-0 fastembed/ONNX engine through the port (an adapter change).
  Measured on the real dataset: retrieval quality **bit-identical** to the
  ONNX engine, at ~2× embed latency (0.030 → 0.055 s/query) and ~2.5 GB of
  venv weight vs onnxruntime's ~0.2 GB.
- **OpenAI-compatible endpoints** — the `openai` engine key points at any
  OpenAI-compatible `/v1/embeddings` server (base URL + API key env from the
  preset); the Lemonade GGUF presets use it.

## Dimension changes and recovery

A model switch can change `dim`. The store tracks `embedding_model_id` per
batch (SQLite keeps the id), and `mem-core re-embed` regenerates every
vector at the new dimension from untouched content — hashes and provenance
unmoved. A dim transition recreates the Lance table
(`recreate_for_dim`); a heal pass re-embeds rows already at the new model
id. The documented rollback is the same move: config swap + re-embed again.
