# dsh-duckai-free

[简体中文](README.md) | [繁体中文](README.ZHTW.md) | [English](README.EN.md)

给 [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness)(DSH) 装上 **DuckAI 免费模型** 。装上之后，模型选择框里会多出一个 `DuckAI Free`（provider id `duckaifree`）分类。

## 它做什么

- **模型列表实时同步**：模型从 duck.ai 的官方目录实时拉取，duck.ai 换模型这里就跟着换，不在插件里写死。
- **思考强度也实时同步**：每个模型支持哪些档位（none / low / medium）直接读官方 `capabilities.reasoning_effort`，不支持的档位不会出现在选择框里。
- **付费模型直接标注**：需要 duck.ai 订阅的模型名字后面带 `（付费）`。
- **GPT Image 2 生图**：选中该模型描述画面，约 25–30 秒返回一张图。
- **自带中继**：插件内置 DuckAI2API 中继（`dist/DuckAI2API.exe`），启用插件时自动在后台启动，**不用装 Python、不用手动跑 bat**。

## 前提

只支持 **Windows**。

插件会自动拉起自带的中继去访问 duck.ai。因为 duck.ai 只对非中国大陆出口 IP 服务，**如果你在中国大陆，必须挂代理**，否则插件**无法使用**

代理端口写在插件配置的 `proxyUrl` 里，例如 `http://127.0.0.1:7890`。

## 安装
最简单的：在插件页面中点击**+添加插件** 输入`dsh-duckai-free`安装即可

插件源代码在 GitHub 上，但中继程序 **DuckAI2API.exe**（约 59 MB）没有存进 Git，请按下面步骤安装：

1. 在 DSH 的 **插件 → 添加插件** 里填入 `https://github.com/Toushou-114514/dsh-duckai-free` 添加插件源。
2. 从 [Releases](https://github.com/Toushou-114514/dsh-duckai-free/releases) 页面下载最新的 `DuckAI2API.exe` 附件。
3. 把下载的 `DuckAI2API.exe` 放到插件安装目录的 `dist/` 文件夹里（与 `dist/.env.example` 同级）。
4. 启用插件，中继会在后台自动启动（首次约 5–15 秒）。新开一个会话，模型选择框里就能看到 `DuckAI Free`。

或者

对**AGENT**说“oi帮我装一下这个插件`https://github.com/Toushou-114514/dsh-duckai-free`”

## 配置

补丁行有三项可配：

```yaml
- id: duckai-free
  name: dsh-duckai-free
  config:
    baseURL: http://127.0.0.1:54188/v1   # 中继地址
    relayPort: 54188                     # 中继端口
    proxyUrl: http://127.0.0.1:7890      # 本地代理（Clash/FlClash/V2Ray 的 HTTP 端口）
```

`proxyUrl` 留空则使用 `dist/.env` 里的 `DUCKAI_PROXY`。

## 限制

- 纯文本对话，对话里的图片不会传给模型。
- 列表里会出现付费模型，但没 duck.ai 订阅调用会失败。
- 生图固定 `1024x1024`、单张。
- 使用量（usage）显示为 0，duck.ai 的流不返回 token 计数。
- 如果你在**中国大陆**，那你得**挂代理**，否则模型用不了。

## 许可

MIT

## 关于

制作 [Toushou](https://github.com/Toushou-114514)

源码 [dsh-duckai-free](https://github.com/Toushou-114514/dsh-duckai-free)
