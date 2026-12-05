# dsh-duckai-free

[简体中文](README.md) | [繁体中文](README.ZHTW.md) | [English](README.EN.md)

給 [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness)(DSH) 裝上 **DuckAI 免費模型** 。裝上之後，模型選擇框裡會多出一個 `DuckAI Free`（provider id `duckaifree`）分類。

## 它做什麼

- **模型列表即時同步**：模型從 duck.ai 的官方目錄即時拉取，duck.ai 換模型這裡就跟著換，不在外掛裡寫死。
- **思考強度也即時同步**：每個模型支援哪些檔位（none / low / medium）直接讀官方 `capabilities.reasoning_effort`，不支援的檔位不會出現在選擇框裡。
- **付費模型直接標註**：需要 duck.ai 訂閱的模型名字後面帶 `（付费）`（介面固定使用簡體標記）。
- **GPT Image 2 生圖**：選中該模型描述畫面，約 25–30 秒返回一張圖。

## 前提

這個外掛是**客戶端**，它需要一個 OpenAI 相容的本地服務 [DuckAI2API](https://github.com/) 在 `http://127.0.0.1:54188/v1` 上運行（預設地址，可在外掛設定裡改）。

中繼負責用無頭瀏覽器和 duck.ai 對話。因為 duck.ai 只對非中國大陸出口 IP 服務，中繼必須走代理，否則會看到 451 / 逾時 / 502 `textarea not found`。

## 安裝

在 DSH 的 **外掛 → 新增外掛** 裡填入

`dsh-duckai-free`

或

`https://github.com/Toushou-114514/dsh-duckai-free`

或者

對**AGENT**說"oi幫我裝一下這個外掛`https://github.com/Toushou-114514/dsh-duckai-free`"

安裝後到外掛設定裡確認 `baseURL` 指向你的中繼，然後新開一個工作階段，模型選擇框裡就能看到 `DuckAI Free`。

## 設定

補丁列只有一項可設定：

```yaml
- id: duckai-free
  name: dsh-duckai-free
  config:
    baseURL: http://127.0.0.1:54188/v1
```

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