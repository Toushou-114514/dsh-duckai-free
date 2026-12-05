# DuckAI Free

在模型选择框里加入 **DuckAI Free** 分类（provider id：`duckaifree`）。模型由本机的 **DuckAI2API** 中继提供——一个把 duck.ai 包装成 OpenAI 兼容接口的本地服务。

## 模型列表实时同步

duck.ai 的可用模型会轮换，所以插件不写死清单：每次打开模型选择框都会向 `GET /v1/models` 取当前目录（15 秒缓存），中继那边换了模型，这里会跟着换。

中继没启动不会让选择框变空：插件退回内置快照，并每 15 秒重试一次。

## 思考强度也实时同步

档位不是插件自己编的，而是逐个模型读 duck.ai 官方目录里的 `capabilities.reasoning_effort`：

| 模型示例 | 官方支持的档位 | 选择框里显示 |
| --- | --- | --- |
| gpt-6-luna | `none`, `low` | none / low |
| gpt-5.4-mini | `none`, `low`, `medium` | none / low / medium |
| tinfoil/gpt-oss-120b | `low` | low |
| mistral-small-2603 | 无 | 不显示档位 |

选中的值原样发给中继（不再做 none/max 之类的换算）。模型不支持的档位不会出现在选择框里；万一目录里出现了但实际跑不通，插件还有兜底：

- **按模型裁剪**——请求的档位若不在该模型的支持列表里，自动换成最接近的更低档。
- **空流自动降档**——duck.ai 目前的 `medium` 对部分模型会返回 200 但内容为空，插件遇到空流会改用更低档重试一次，不会给你空回复。

## GPT Image 2（生图）

选中它并描述画面，插件调用中继的 `POST /v1/images/generations`，把结果以 Markdown 图片写回对话。单张约 25–30 秒，图片由中继的 `/v1/images/content/<id>` 提供。

## 运行前提

1. 中继在 `http://127.0.0.1:54188` 上运行（`start.bat`）。没启动时请求会立刻报 “relay is not reachable”。
2. duck.ai 只对非中国大陆出口 IP 服务，中继必须走代理；否则会看到 451、连接超时或 502 `textarea not found`。

## 图标

duck.ai 官方图标：`https://duck.ai/favicon.ico` 只有 48×48，改用同站点 180×180 的 `apple-touch-icon.png` 以保证清晰度。

## 已知限制

- 目录中的 **付费档** 模型（GPT-6.1 Terra、GPT-6.2 Sol、Claude Sonnet/Opus 5.5 等）会出现在列表里，名字后面直接标 `（付费）`；没有 duck.ai 订阅时调用会失败。
- 只转发文本：对话里粘贴的图片不会传给模型。
- 工具定义会原样传给中继，但 duck.ai 侧默认不开启工具路由，模型通常不会真的调用工具。
- 生图固定 `1024x1024`、单张。
