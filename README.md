# dsh-duckai-free

[简体中文](README.md) | [繁体中文](README.ZHTW.md) | [English](README.EN.md)

给 [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness)(DSH) 装上 **DuckAI 免费模型** 。装上之后，模型选择框里会多出一个 `DuckAI Free`（provider id `duckaifree`）分类。

## 它做什么

- **模型列表实时同步**：模型从 duck.ai 的官方目录实时拉取，duck.ai 换模型这里就跟着换，不在插件里写死。
- **思考强度也实时同步**：每个模型支持哪些档位（none / low / medium）直接读官方 `capabilities.reasoning_effort`，不支持的档位不会出现在选择框里。
- **付费模型直接标注**：需要 duck.ai 订阅的模型名字后面带 `（付费）`。
- **GPT Image 2 生图**：选中该模型描述画面，约 25–30 秒返回一张图。

## 前提

这个插件是**客户端**，它需要一个 OpenAI 兼容的本地服务 [DuckAI2API](https://github.com/) 在 `http://127.0.0.1:54188/v1` 上运行（默认地址，可在插件配置里改）。

中继负责用无头浏览器和 duck.ai 对话。因为 duck.ai 只对非中国大陆出口 IP 服务，中继必须走代理，否则会看到 451 / 超时 / 502 `textarea not found`。

## 安装

在 DSH 的 **插件 → 添加插件** 里填入

`dsh-duckai-free`

或

`https://github.com/Toushou-114514/dsh-duckai-free`

或者

对**AGENT**说"oi帮我装一下这个插件`https://github.com/Toushou-114514/dsh-duckai-free`"

安装后到插件设置里确认 `baseURL` 指向你的中继，然后新开一个会话，模型选择框里就能看到 `DuckAI Free`。

## 配置

补丁行只有一项可配：

```yaml
- id: duckai-free
  name: dsh-duckai-free
  config:
    baseURL: http://127.0.0.1:54188/v1
```

## 限制

- 纯文本对话，对话里的图片不会传给模型。
- 列表里会出现付费模型，但没 duck.ai 订阅调用会失败。
- 生图固定 `1024x1024`、单张。
- 使用量（usage）显示为 0，duck.ai 的流不返回 token 计数。
- 如果你在**中国大陆**，那你得**挂代理**，否则模型用不了、IP 会被 ban。

## 许可

MIT

## 关于

制作 [Toushou](https://github.com/Toushou-114514)

源码 [dsh-duckai-free](https://github.com/Toushou-114514/dsh-duckai-free)