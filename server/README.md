# 命途对决服务端插件

把 astral-duel 桌面游戏挂到 DSH 的 HTTP 服务上，并提供受令牌保护的卡牌提交 API。公开入口默认是：

- 游戏：`https://123.56.96.19:8080/astral-duel/`
- 状态：`https://123.56.96.19:8080/astral-duel/api/status`
- 提交：`POST https://123.56.96.19:8080/astral-duel/api/submit`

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

注入后会创建 profile junction，并写入 `~/.dsh/super-injector/registry.json`，重启后自动恢复。`tools/validate.cjs` 与页面、静态文件仍由本仓库提供。

## 公网路由

nginx 的 `/astral-duel/` 位置必须像 `/cardforge/` 一样免 DSH 登录，同时保留 `/cardforge/` 的现有行为。该配置在仓库外，由部署者维护。
