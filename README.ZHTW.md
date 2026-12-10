# dsh-duckai-free

[简体中文](README.md) | [繁體中文](README.ZHTW.md) | [English](README.EN.md)

為 [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness)（DSH）裝上 **DuckAI 免費模型**。裝上之後，模型選擇框裡會多出一個 `DuckAI Free`（provider id `duckaifree`）分類。

## 它做什麼

- **模型清單即時同步**：模型從 duck.ai 的官方目錄即時拉取，duck.ai 換模型這裡就跟著換，不會寫死在外掛裡。
- **思考強度也即時同步**：每個模型支援哪些檔位（none / low / medium）直接讀官方 `capabilities.reasoning_effort`，不支援的檔位不會出現在選擇框裡。
- **付費模型直接標註**：需要 duck.ai 訂閱的模型名稱後面會標上 `（付费）`。
- **GPT Image 2 生圖**：選中該模型並描述畫面，約 25–30 秒回傳一張圖。
- **內建中繼**：外掛內建 DuckAI2API 中繼（`dist/DuckAI2API.exe`），啟用外掛時自動在背景啟動，**不用裝 Python、不用手動跑 bat**。

## 前提

僅支援 **Windows**。

外掛會自動拉起內建的中繼去存取 duck.ai。因為 duck.ai 只對非中國大陸出口 IP 服務，**如果你在中國大陸，必須掛代理**，否則外掛**無法使用**。

代理埠寫在外掛設定的 `proxyUrl` 裡，例如 `http://127.0.0.1:7890`。

## 安裝

最簡單的：在外掛頁面點擊 **+新增外掛**，輸入 `dsh-duckai-free` 安裝即可。

外掛原始碼在 GitHub 上，但中繼程式 **DuckAI2API.exe**（約 59 MB）沒有存進 Git，請依下列步驟安裝：

1. 在 DSH 的 **外掛 → 新增外掛** 裡填入 `https://github.com/Toushou-114514/dsh-duckai-free` 新增外掛來源。
2. 從 [Releases](https://github.com/Toushou-114514/dsh-duckai-free/releases) 頁面下載最新的 `DuckAI2API.exe` 附件。
3. 把下載的 `DuckAI2API.exe` 放到外掛安裝目錄的 `dist/` 資料夾裡（與 `dist/.env.example` 同級）。
4. 啟用外掛，中繼會在背景自動啟動（首次約 5–15 秒）。新開一個工作階段，模型選擇框裡就能看到 `DuckAI Free`。

或者

對 **AGENT** 說「oi 幫我裝一下這個外掛 `https://github.com/Toushou-114514/dsh-duckai-free`」

## 設定

修補區塊有三項可設定：

```yaml
- id: duckai-free
  name: dsh-duckai-free
  config:
    baseURL: http://127.0.0.1:54188/v1   # 中繼位址
    relayPort: 54188                     # 中繼埠
    proxyUrl: http://127.0.0.1:7890      # 本機代理（Clash/FlClash/V2Ray 的 HTTP 埠）
```

`proxyUrl` 留空則使用 `dist/.env` 裡的 `DUCKAI_PROXY`。

## 限制

- 純文字對話，對話裡的圖片不會傳給模型。
- 清單裡會出現付費模型，但沒有 duck.ai 訂閱呼叫會失敗。
- 生圖固定 `1024x1024`、單張。
- 使用量（usage）顯示為 0，duck.ai 的串流不回傳 token 計數。
- 如果你在**中國大陸**，那你得**掛代理**，否則模型用不了。

## 授權

MIT

## 關於

製作 [Toushou](https://github.com/Toushou-114514)

原始碼 [dsh-duckai-free](https://github.com/Toushou-114514/dsh-duckai-free)
