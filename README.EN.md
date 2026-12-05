# dsh-duckai-free

[简体中文](README.md) | [繁体中文](README.ZHTW.md) | [English](README.EN.md)

Adds **free DuckAI models** to [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness) (DSH). Once installed, the model picker gains a `DuckAI Free` category (provider id `duckaifree`).

## What it does

- **Live model list**: models come straight from duck.ai's own catalog, so when duck.ai swaps models the picker follows — nothing is hard-coded.
- **Live thinking tiers**: the tiers each model supports (none / low / medium) are read from the official `capabilities.reasoning_effort` field, so unsupported tiers never appear in the picker.
- **Paid models marked**: models that need a duck.ai subscription carry the literal marker `（付费）` right after the name (the marker stays in Chinese in the UI).
- **GPT Image 2 generation**: select that model, describe the picture, and an image comes back in roughly 25–30 seconds.

## Requirements

This plugin is a **client**. It needs an OpenAI-compatible local service, [DuckAI2API](https://github.com/), running at `http://127.0.0.1:54188/v1` (the default address; changeable in the plugin config).

That relay talks to duck.ai through a headless browser. Because duck.ai only serves IPs outside mainland China, the relay must go through a proxy — otherwise you get 451, timeouts, or 502 `textarea not found`.

## Installation

In DSH, open **Plugins → Add plugin** and enter

`dsh-duckai-free`

or

`https://github.com/Toushou-114514/dsh-duckai-free`

or tell your **AGENT**: "oi help me install this plugin `https://github.com/Toushou-114514/dsh-duckai-free`"

After installing, check in the plugin settings that `baseURL` points at your relay, then start a new session — `DuckAI Free` will appear in the model picker.

## Configuration

The patch row has a single setting:

```yaml
- id: duckai-free
  name: dsh-duckai-free
  config:
    baseURL: http://127.0.0.1:54188/v1
```

## Limitations

- Text only: images in the conversation are not forwarded to the model.
- Paid models are listed, but calls fail without a duck.ai subscription.
- Image generation is fixed at `1024x1024`, one image per request.
- Usage shows 0: duck.ai's stream reports no token counts.

## License

MIT

## About

Made by [Toushou](https://github.com/Toushou-114514)

Repository: [dsh-duckai-free](https://github.com/Toushou-114514/dsh-duckai-free)