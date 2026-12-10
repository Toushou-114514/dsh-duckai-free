# dsh-duckai-free

[简体中文](README.md) | [繁體中文](README.ZHTW.md) | [English](README.EN.md)

Bring **DuckAI free models** to [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness) (DSH). After installing, a `DuckAI Free` category (provider id `duckaifree`) will appear in the model picker.

## What it does

- **Live model list sync**: Models are pulled in real time from duck.ai's official catalog. When duck.ai swaps models, this list follows — nothing is hardcoded in the plugin.
- **Live thinking-tier sync**: Which tiers each model supports (none / low / medium) is read directly from the official `capabilities.reasoning_effort`. Unsupported tiers won't show up in the picker.
- **Paid models labeled**: Models that require a duck.ai subscription are marked with `(付费)` after their name.
- **GPT Image 2 generation**: Pick this model, describe the scene, and get an image back in about 25–30 seconds.
- **Bundled relay**: The plugin ships with the DuckAI2API relay (`dist/DuckAI2API.exe`), which auto-starts in the background when the plugin is enabled — **no Python to install, no .bat to run manually**.

## Prerequisites

**Windows only.**

The plugin launches the bundled relay to reach duck.ai. Since duck.ai only serves non–mainland-China exit IPs, **if you are in mainland China you must use a proxy**, otherwise the plugin **won't work**.

The proxy port is set in the plugin config's `proxyUrl`, e.g. `http://127.0.0.1:7890`.

## Installation

Easiest: in the plugins page click **+ Add Plugin**, enter `dsh-duckai-free`, and install.

The plugin source is on GitHub, but the relay binary **DuckAI2API.exe** (~59 MB) is not stored in Git. Please install it with the steps below:

1. In DSH's **Plugins → Add Plugin**, enter `https://github.com/Toushou-114514/dsh-duckai-free` to add the plugin source.
2. Download the latest `DuckAI2API.exe` asset from the [Releases](https://github.com/Toushou-114514/dsh-duckai-free/releases) page.
3. Put the downloaded `DuckAI2API.exe` into the plugin install directory's `dist/` folder (next to `dist/.env.example`).
4. Enable the plugin; the relay auto-starts in the background (about 5–15 seconds on first run). Open a new session and you'll see `DuckAI Free` in the model picker.

Or

Tell the **AGENT**: "hey install this plugin for me `https://github.com/Toushou-114514/dsh-duckai-free`".

## Configuration

The patch block has three configurable fields:

```yaml
- id: duckai-free
  name: dsh-duckai-free
  config:
    baseURL: http://127.0.0.1:54188/v1   # relay address
    relayPort: 54188                     # relay port
    proxyUrl: http://127.0.0.1:7890      # local proxy (HTTP port of Clash/FlClash/V2Ray)
```

If `proxyUrl` is left empty, the `DUCKAI_PROXY` in `dist/.env` is used instead.

## Limitations

- Text-only chat; images in a conversation are not passed to the model.
- Paid models appear in the list, but calling them without a duck.ai subscription will fail.
- Image generation is fixed at `1024x1024`, single image.
- Usage is shown as 0; duck.ai's stream doesn't return token counts.
- If you are in **mainland China**, you must **use a proxy**, otherwise the models won't work.

## License

MIT

## About

Made by [Toushou](https://github.com/Toushou-114514)

Source: [dsh-duckai-free](https://github.com/Toushou-114514/dsh-duckai-free)
