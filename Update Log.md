# Update Log

> 记录每次更新 GitHub 仓库时改动的内容（插件更新、仓库文件修改等）。

## 2026 年 12 月 06 日

- 插件更新：`1.5.2`——设置页模型列表改为三列（模型名称 / 思考强度 / 付费情况），第一列直接显示 duck.ai 官方原名；新增 `版本` 显示于「关于」区；IP 地区检测改用 Cloudflare `/cdn-cgi/trace`（国内可访问），备用 `ip-api.com`；修复中继缺少 CORS 头导致浏览器取不到模型列表的问题（重打包内置 exe）；服务停止改为按端口清理中继进程。
- 插件更新：移除设置页的「配置」弹窗按钮、启动 / 停止按钮与模型改名功能（`renamesJson` 配置项一并删除），模型名称统一取 duck.ai 原名，避免自定义改名残留。
- 仓库内容修改：同步 `Update Log.md`；`cordis.patch.yml` 移除 `renamesJson` 默认值与旧改名数据。

## 2026 年 12 月 05 日

- 插件更新：插件内置 Windows 版 DuckAI2API 中继（`dist/DuckAI2API.exe`），启用插件即自动后台启动服务，无需 Python / venv / 手动运行 bat；新增 `relayPort`、`proxyUrl` 配置项；模型名称的付费标记 `（付费）`、思考强度档位、模型列表均实时读取 duck.ai 官方目录。
- 仓库内容修改：同步更新 `README.md`、`README.EN.md`、`README.ZHTW.md` 三份说明（安装方式、内置中继、代理配置、Windows 限制）；`cordis.patch.yml` 增加 `proxyUrl` 配置与注释；`.gitignore` 忽略 `dist/.env`；`.gitattributes` 将 `*.exe` 标记为二进制；删除未使用的 `duckai-relay-launcher.js`。

## 2026 年 12 月 05 日（仓库历史）

- 仓库内容修改：同步三份 README 的 AGENT 安装说明（简体中文 / 繁体中文 / 英文）。
- 插件更新：`dsh-duckai-free` 1.4.1 初始发布——DuckAI Free 供应商，实时模型列表、实时思考强度档位、GPT Image 2 生图；新增 `.gitignore` 与 `.gitattributes`。