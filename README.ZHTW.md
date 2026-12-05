# dsh-duckai-free

[简体中文](README.md) | [繁体中文](README.ZHTW.md) | [English](README.EN.md)

給 [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness)(DSH) 裝上 **DuckAI 免費模型** 。裝上之後，模型選擇框裡會多出一個 `DuckAI Free`（provider id `duckaifree`）分類。

## 它做什麼

- **模型列表即時同步**：模型從 duck.ai 的官方目錄即時拉取，duck.ai 換模型這裡就跟著換，不在外掛裡寫死。
- **思考強度也即時同步**：每個模型支援哪些檔位（none / low / medium）直接讀官方 `capabilities.reasoning_effort`，不支援的檔位不會出現在選擇框裡。
- **付費模型直接標註**：需要 duck.ai 訂閱的模型名字後面帶 `（付费）`（介面固定使用簡體標記）。
- **GPT Image 2 生圖**：選中該模型描述畫面，約 25–30 秒返回一張圖。
- **自帶中繼**：外掛內建 DuckAI2API 中繼（`dist/DuckAI2API.exe`），啟用外掛時自動在背景啟動，**不用裝 Python、不用手動跑 bat**。

## 前提

僅支援 **Windows**。

外掛會自動拉起自帶的中繼去存取 duck.ai。因為 duck.ai 只對非中國大陸出口 IP 服務，**如果你在中國大陸，必須掛代理**，否則模型列表會退回內建快照（全部免費、沒有思考檔位）。

代理位址寫在外掛設定的 `proxyUrl` 裡，例如 `http://127.0.0.1:7890`。

## 安裝

在 DSH 的 **外掛 → 新增外掛** 裡填入

`dsh-duckai-free`

或

`https://github.com/Toushou-114514/dsh-duckai-free`

或者

對**AGENT**說"oi幫我裝一下這個外掛`https://github.com/Toushou-114514/dsh-duckai-free`"

啟用外掛後中繼會在背景自動啟動（首次約 5–15 秒），新開一個工作階段，模型選擇框裡就能看到 `DuckAI Free`。

## 設定

補丁列有三項可設定：

```yaml
- id: duckai-free
  name: dsh-duckai-free
  config:
    baseURL: http://127.0.0.1:54188/v1   # 中繼位址
    relayPort: 54188                     # 中繼連接埠
    proxyUrl: http://127.0.0.1:7890      # 本地代理（Clash/FlClash/V2Ray 的 HTTP 連接埠）
```

`proxyUrl` 留空則使用 `dist/.env` 裡的 `DUCKAI_PROXY`。

## 限制

- 純文字對話，對話裡的圖片不會傳給模型。
- 列表裡會出現付費模型，但沒 duck.ai 訂閱呼叫會失敗。
- 生圖固定 `1024x1024`、單張。
- 使用量（usage）顯示為 0，duck.ai 的流不回傳 token 計數。
- 如果你在**中國大陸**，那你得**掛代理**，否則模型用不了、IP 會被 ban。

## 授權

MIT

## 關於

製作 [Toushou](https://github.com/Toushou-114514)

原始碼 [dsh-duckai-free](https://github.com/Toushou-114514/dsh-duckai-free)
