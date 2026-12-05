# dsh-duckai-free

[简体中文](README.md) | [繁体中文](README.ZHTW.md) | [English](README.EN.md)

Adds **free DuckAI models** to [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness) (DSH). Once installed, the model picker gains a `DuckAI Free` category (provider id `duckaifree`).

## What it does

- **Live model list**: models come straight from duck.ai's own catalog, so when duck.ai swaps models the picker follows — nothing is hard-coded.
- **Live thinking tiers**: the tiers each model supports (none / low / medium) are read from the official `capabilities.reasoning_effort` field, so unsupported tiers never appear in the picker.
- **Paid models marked**: models that need a duck.ai subscription carry the literal marker `（付费）` right after the name (the marker stays in Chinese in the UI).
- **GPT Image 2 generation**: select that model, describe the picture, and an image comes back in roughly 25–30 seconds.
- **Bundled relay**: the plugin ships DuckAI2API as `dist/DuckAI2API.exe` and starts it in the background when the plugin is enabled — no Python install, no batch file.

## Requirements

**Windows only.**

The plugin starts its bundled relay, which talks to duck.ai. Because duck.ai only serves IPs outside mainland China, **you need a proxy** there — otherwise the catalog falls back to the built-in snapshot (all free, no thinking tiers).

Set your proxy in the plugin config as `proxyUrl`, e.g. `http://127.0.0.1:7890`.

## Installation

In DSH, open **Plugins → Add plugin** and enter

`dsh-duckai-free`

or

`https://github.com/Toushou-114514/dsh-duckai-free`

or tell your **AGENT**: "oi help me install this plugin `https://github.com/Toushou-114514/dsh-duckai-free`"

After enabling, the bundled relay starts automatically in the background (5–15 seconds on first run). Start a new session and `DuckAI Free` appears in the model picker.

## Configuration

The patch row has three settings:

```yaml
- id: duckai-free
  name: dsh-duckai-free
  config:
    baseURL: http://127.0.0.1:54188/v1   # relay root
    relayPort: 54188                     # relay port
    proxyUrl: http://127.0.0.1:7890      # local HTTP proxy (Clash / FlClash / V2Ray)
```

Leave `proxyUrl` empty to use `DUCKAI_PROXY` from `dist/.env`.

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
