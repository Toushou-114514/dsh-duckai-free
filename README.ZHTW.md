# dsh-duckai-free

[简体中文](README.md) | [繁体中文](README.ZHTW.md) | [English](README.EN.md)

給 [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness)(DSH) 裝上 **DuckAI 免費模型**。安裝之後，模型選擇框裡會多出一個 `DuckAI Free`（provider id `duckaifree`）分類。

## 它做什麼

- **模型清單即時同步**：模型從 duck.ai 的官方目錄即時抓取，duck.ai 換模型這裡就跟著換，不在外掛裡寫死。
- **思考強度也即時同步**：每個模型支援哪些等級（none / low / medium）直接讀官方 `capabilities.reasoning_effort`，不支援的等級不會出現在選擇框裡。
- **付費模型直接標註**：需要 duck.ai 訂閱的模型名稱後面帶 `（付费）`（介面固定使用簡體標記）。
- **GPT Image 2 生圖**：選中該模型描述畫面，約 25–30 秒回傳一張圖。

## 前提

這個外掛是**用戶端**，它需要一個 OpenAI 相容的本機服務 [DuckAI2API](https://github.com/) 在 `http://127.0.0.1:54188/v1` 上執行（預設位址，可在外掛設定裡改）。

中繼負責用無頭瀏覽器與 duck.ai 對話。因為 duck.ai 只對非中國大陸出口 IP 提供服務，中繼必須走代理，否則會看到 451 / 逾時 / 502 `textarea not found`。

## 安裝

在 DSH 的 **外掛 → 新增外掛** 裡填入

`dsh-duckai-free`

或

`https://github.com/Toushou-114514/dsh-duckai-free`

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

- 只轉發文字，對話裡的圖片不會傳給模型。
- 目錄中的付費模型會列出來，但沒有 duck.ai 訂閱時呼叫會失敗。
- 生圖固定 `1024x1024`、單張。
- 使用量（usage）顯示為 0：duck.ai 的串流不回傳 token 計數。

## 授權

MIT

## 關於

製作 [Toushou](https://github.com/Toushou-114514)

儲存庫 [dsh-duckai-free](https://github.com/Toushou-114514/dsh-duckai-free)
