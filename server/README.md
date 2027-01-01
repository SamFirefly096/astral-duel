# 命途对决服务端插件

把 astral-duel 桌面游戏挂到 DSH 的 HTTP 服务上，并提供受令牌保护的卡牌提交 API。公开入口默认是：

- 游戏：`https://123.56.96.19:8080/astral-duel/`
- 状态：`https://123.56.96.19:8080/astral-duel/api/status`
- 提交：`POST https://123.56.96.19:8080/astral-duel/api/submit`
- AI 效果解析：`POST https://123.56.96.19:8080/astral-duel/api/parse`（接口保留；当前网页编辑层已隐藏 AI/效果编辑入口）

## 提交 API

请求体：

```json
{
  "cards": ["完整 cards.json 数组"],
  "baseRevision": "页面加载时的 git SHA",
  "message": "编辑卡牌：1 张"
}
```

管理员令牌通过 `X-Astral-Token` 请求头传入（也可以放在请求体 `token` 字段）。令牌文件：

```
~/.dsh/astral-duel-admin-token.txt
```

服务端会：

1. 校验令牌、页面版本、仓库是否干净且与 `origin/main` 同步；
2. 用仓库的 `tools/validate.cjs` 校验卡牌数量、编号、顺序、基础字段、参数结构；
3. 写入 `cards.json`，`git commit`，再 `git push origin main`；
4. 推送失败时回滚本地牌库。

没有管理员令牌就无法修改仓库。游戏本身不需要令牌。

## AI 效果解析 API

请求体：

```json
{
  "text": "登场：对一个敌方随从造成2点伤害。",
  "card": { "type": "随从", "target": "", "params": {} }
}
```

编辑器会发送完整卡牌草稿；`card` 至少需要 `type`，完整时服务端会调用 `validateCard` 复核。

响应示例：

```json
{
  "ok": true,
  "target": "enemy",
  "effects": [{ "when": "play", "action": "strike", "n": 2, "target": "chosen" }],
  "summary": "登场对一个敌方随从造成2点伤害。",
  "warnings": [],
  "provider": "deepseek-official",
  "model": "deepseek-flash"
}
```

- 当现有动作无法表达条件、计数、重复、延迟等机制时，模型会返回 `action: "custom"` 的行，带 `label` 和自定义指令数组 `custom`；真正结算的是 `custom`。自定义指令不执行 JavaScript，由 `model.js` 的校验器和 `engine.js` 的解释器按白名单执行。
- 卡牌可选的 `traits`（自定义特性，分号分隔）、`path`（命途）、`type`（类型）和 `related`（手动关联卡 key 数组）都会随完整卡牌校验并保留；AI 解析只改 `target` 与 `effects`，不会改命途、类型、关联卡牌或规则类型。
- 公开接口，不需要令牌；按 IP 每 10 分钟 20 次，最多 2 个并发。
- 通过 `ctx.get("llm")` 调用宿主 `llm` 服务及当前默认模型，不可用时回退到 `deepseek-official` / `deepseek-flash`。未提供 `llm` 时会短暂等待再返回 503；插件不把 `llm` 声明为必需注入，页面与提交 API 不受影响。
- 每次请求都会读取最新的 `model.js` / `rules.js`，并读取 `cards.json` 中 `type` 为「衍生物」的卡牌：召唤 token 白名单同时包含 `rules.js` 的召唤物和这些衍生物卡。模型输出中的字段逐条清洗，自定义指令递归校验；`card` 完整时再调用 `validateCard`。
- 返回 `Access-Control-Allow-Origin: *` 与 `OPTIONS` 预检响应，供 GitHub Pages 静态入口跨域调用。
- 错误响应为 `{ "ok": false, "error": "中文原因" }`；失败不会修改任何牌库或本地文件。

## 环境变量

| 变量 | 默认值 | 说明 |
| --- | --- | --- |
| `ASTRAL_DUEL_DIR` | 自动探测仓库根目录 | 游戏与 git 仓库路径 |
| `ASTRAL_DUEL_ADMIN_TOKEN` | 读取令牌文件 | 管理员令牌 |
| `ASTRAL_DUEL_ADMIN_TOKEN_FILE` | `~/.dsh/astral-duel-admin-token.txt` | 令牌文件 |
| `ASTRAL_DUEL_PUBLIC_URL` | `https://123.56.96.19:8080/astral-duel/` | 页面展示的公开地址 |
| `ASTRAL_DUEL_BRANCH` | `main` | 推送分支 |
| `ASTRAL_DUEL_GIT_SSH_COMMAND` | `ssh -i /root/.ssh/id_docflow -o IdentitiesOnly=yes -o BatchMode=yes` | git SSH 命令 |

## 热注入

```text
dev_inject_plugin {"dir": "/root/1/astral-duel/server"}
```

注入后会创建 profile junction，并写入 `~/.dsh/super-injector/registry.json`，重启后自动恢复。`tools/validate.cjs` 与页面、静态文件仍由本仓库提供。AI 解析依赖宿主 `llm` 服务（通过 `ctx.get("llm")` 读取），与提交 API 共用同一个页面进程。

## 公网路由

nginx 的 `/astral-duel/` 位置必须像 `/cardforge/` 一样免 DSH 登录，同时保留 `/cardforge/` 的现有行为。该配置在仓库外，由部署者维护。
