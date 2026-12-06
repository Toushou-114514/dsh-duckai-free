# Update Log

> 记录每次更新 GitHub 仓库时改动的内容（插件更新、仓库文件修改等）。

## 2026 年 12 月 05 日

- 插件更新：插件内置 Windows 版 DuckAI2API 中继（`dist/DuckAI2API.exe`），启用插件即自动后台启动服务，无需 Python / venv / 手动运行 bat；新增 `relayPort`、`proxyUrl` 配置项；模型名称的付费标记 `（付费）`、思考强度档位、模型列表均实时读取 duck.ai 官方目录。
- 仓库内容修改：同步更新 `README.md`、`README.EN.md`、`README.ZHTW.md` 三份说明（安装方式、内置中继、代理配置、Windows 限制）；`cordis.patch.yml` 增加 `proxyUrl` 配置与注释；`.gitignore` 忽略 `dist/.env`；`.gitattributes` 将 `*.exe` 标记为二进制；删除未使用的 `duckai-relay-launcher.js`。

## 2026 年 12 月 05 日（仓库历史）

- 仓库内容修改：同步三份 README 的 AGENT 安装说明（简体中文 / 繁体中文 / 英文）。
- 插件更新：`dsh-duckai-free` 1.4.1 初始发布——DuckAI Free 供应商，实时模型列表、实时思考强度档位、GPT Image 2 生图；新增 `.gitignore` 与 `.gitattributes`。
