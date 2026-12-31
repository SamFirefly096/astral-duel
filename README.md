# 命途对决

手机横屏优先的单人卡牌对战 Demo。卡牌来自《崩坏：星穹铁道》数据库，覆盖 **1.0–4.8** 的 578 张基础牌，额外加入 9 张毁灭传说牌，共 587 张。

每方有 7 个位置，随从、普通战场和特殊战场共用。普通战场可同时存在多个。每方限一个特殊战场，不可摧毁，场满时仍可用新的特殊战场替换。纳努克的传送门占一个位置，己方回合结束时若有空位就召唤一个军团随从。

在图鉴选择「新卡 → 类型 → 战场」可创建普通或特殊战场。在法术、随从或战场的自定义效果中选择「赋予己方英雄被动」，可设置被动效果和数值。英雄左侧仅保留最新的被动，不占场上位置。右侧的主动回响仍可使用。

[完整毁灭牌表](design/毁灭.md)标出了 15 张已实装牌和 35 张待核对草案。[可筛选的牌表](毁灭牌表.html)可以下载后直接打开。试玩请选择第一副预组「燃血终途」。图鉴搜索「毁灭试作」可筛出九张新传说牌。设计分支合并到主分支后，更新才会出现在公开站点。

## 公网入口

- GitHub Pages（推荐，GitHub 云托管，已启用）：<https://samfirefly096.github.io/astral-duel/>。仓库是公开仓库，公开 Pages 站点免费，不需要 GitHub Enterprise；Settings → Pages 里的「Visibility / GitHub Enterprise 30 天试用」只用于私有 Pages 可见性，可以忽略。当前 Source 为「GitHub Actions」，每次 push 到 `main` 由 `.github/workflows/pages.yml` 校验并部署。
- 当前服务器回退入口：<https://123.56.96.19:8080/astral-duel/>（免 DSH 登录）。
- AI 效果解析 API：<https://123.56.96.19:8080/astral-duel/api/parse>。GitHub Pages 入口的「AI 解析」会跨域调用它，接口说明见下文。

两个入口都可以对局和本地编辑卡牌；编辑后先存入草稿，再在「修改草稿」里统一推送。写回 `main` 的方式不同：

- GitHub Pages 入口：统一推送时填写只允许本仓库 `Contents: Read and write` 的细粒度 GitHub PAT。页面先比对远端 `cards.json`，再用 GitHub API 一次写入全部草稿，最后触发 GitHub Actions 重新部署。
- 当前服务器入口：统一推送时调用服务器 `/api/submit`，需要服务器管理员令牌 `~/.dsh/astral-duel-admin-token.txt`；服务端校验、提交并推送。
- GitHub Pages 的首次开启和 PAT 的创建必须由仓库所有者操作：只有 SSH 推送权限不能改 Pages 设置，也不能调用需要 GitHub 身份的 API。GitHub 默认 `GITHUB_TOKEN` 不能自动开启 Pages。

## 当前卡牌

- 星铁 1.0–4.8：101 名角色（含开拓者形态）、174 个光锥、303 个敌人，共 578 张。
- 每张卡带有版本、命途、属性、稀有度，以及卡牌详情里的「星穹铁道原技能」原文。
- 立绘暂缺，使用命途占位图。
- 敌人包括普通、精英、首领、周本首领、召唤物与幻象；在牌局中作为「中立」随从牌使用。原「开拓」中立牌池已统一改名为「中立」，303 个敌人仍全部可用于任意命途的卡组。

敌人清单来自 BiliGame「敌人一览」的 303 条条目；角色与光锥来自星穹铁道 4.8 数据库快照。卡牌 ID 从 111 开始。

## 运行

- 已有独立版时，直接用浏览器打开 `命途对决.html`。离线版内嵌打包时的牌库，可从图鉴拉取新版。
- 下载源码后，执行 `node tools/package.cjs` 生成独立版。无需安装 npm 依赖。也可直接打开 `index.html` 并选择同目录下的 `cards.json`。
- 静态网页部署后，`index.html` 自动读取同目录的 `cards.json`。在网址末尾添加 `#cards` 可直接打开图鉴。

## 资源与法术

打出卡牌和使用命途回响消耗战技点。角色原技能仅供对照，对局中的实际效果以图鉴牌面为准。加冕按各牌自己的里程重复触发，保留溢出进度。

光锥都属于法术，施放后进入弃牌堆并触发施法效果。多张法术可增益同一个随从，持续能力在随从离场时一并失去。

## 状态和目标

- 冰冻（`iceT`）跳过随从下一次本可使用的攻击机会。已攻击或刚入场且不能攻击的随从会保留冰冻。冰冻不叠加，禁锢仍为独立效果。
- 感电（`shockT`）在目标所属方的回合结束时按层数造成伤害，并以同样数值伤害左右相邻随从。英雄没有相邻随从。结算后减少一层。
- 风化（`windT`）在目标所属方的回合结束时按层数永久降低生命上限，同时从当前生命扣除相同数值，可致死，结算后减少一层。
- 打出目标可选英雄、随从、角色或随机范围。同一张牌的登场动作共用一个打出目标。未指定范围的指向效果会等待点选，点击场上的待结算牌可原位收回。无指向的动作照常直接结算。
- 多个战斗关键词用全角分号分隔，如「突进；嘲讽」。在动作列表选择施加状态，或在文字生成中输入“登场：冰冻一个敌方随从。”或“施放：对目标施加2层感电。”。

## 效果模型

卡牌使用数据驱动的 `effects`，字段为 `when`、`action`、`n`，必要时带 `target` 或 `token`。`action` 为 `custom` 时还带 `label`（牌面说明）与 `custom`（指令数组），见下文「自定义效果路径」：

- 触发：`play`、`crown`、`start`、`end`、`attack`、`damaged`、`death`、`spell`。
- 动作：原有的抽牌、直伤、群伤、护盾、治疗、燃烧、推演，以及新增的 `strike`、`splash`、`shieldT`、`healT`、`buffT`、`weakenT`、`burnT`、`erodeT`、`freezeT`、`attackUp`、`healthUp`、`mana`、`summon`、`buffAll`、`shieldAll`、`healAll`、`weakenAll` 等。
- 目标：`foe`（敌方随从或英雄）、`allies`（己方英雄或随从）、`ally`、`enemy`、`randomEnemy`、`randomAlly` 等。
- 牌面显示：法术牌的 `play` 触发显示为「施放」，编辑器、卡牌文字与战斗日志一致；其他牌显示为「登场」。

技能改写原则：

- 角色以登场、攻击、受伤、谢幕等事件触发牌面能力。
- 光锥作为法术，可指定友方随从并赋予它新的能力。
- 敌人：选取一个代表技能作为登场效果。
- 天赋、秘技、额外能力与未改写的分支保留在「星穹铁道原技能」中展示；其中「战斗开始时召唤」会转成登场召唤。

卡牌引擎仍是 30 生命、7 随从位、10 手牌上限、逐回合增加战技点直至 10 点、每方 1 战场位的卡牌对战。卡组仍遵循 30 张、经典构筑 15 职业 + 15 中立、同名最多 2、传说限 1。敌人是「中立」牌，可补足经典构筑的中立位。

## 卡牌特性

卡牌可以带自定义「特性」，用于分类和筛选。数据字段为 `traits`，保存时统一用全角分号分隔，例如：

```json
{ "traits": "巡海游侠；星核猎手" }
```

- 编辑器在「打出目标」下方提供「特性」输入，可填任意自定义名称；保存时会去掉空项和重复项。
- 每张牌最多 16 个特性，单个特性最多 24 字；内容不能包含 `<>&"'`。导入时也接受顿号、逗号和英文分号分隔。
- 图鉴和「星穹数据库」都增加了「特性」筛选，搜索框也会匹配特性文本；卡牌详情会显示特性。
- 特性只用于标识、编辑和筛选，不参与牌面或战斗结算。旧草稿和旧 `cards.json` 中的 `path:"开拓"` 会自动迁移为 `path:"中立"`。

## 卡牌分类与命途

卡牌现在可以在编辑器里修改命途（`path`）和分类（`kind`）：

- `path`：9 个可构筑命途或「中立」。原版卡牌也可以改命途；规则类型（`type`：随从/法术/战场）仍作为原版卡牌的身份固定，避免破坏已有动作结构。
- `kind`：角色、光锥、敌人、衍生物、命途工坊。未填写时按卡牌 key 自动推断；编辑器里可以显式设置。图鉴与星穹数据库都提供分类筛选。

分类设为「衍生物」后：

- 卡牌仍保留在图鉴与星穹数据库，可继续查看和编辑；它保留原来的随从/法术/战场结算方式。
- 不能再加入卡组，也不会被「补齐」、随机发现或礼物等效果生成；已有卡组在游玩时会临时替换为同命途、费用接近的可构筑牌，已保存的原始列表不变。
- 仅设置分类不会自动让它成为可召唤 token；要让 `summon` 动作能召唤它，仍需要在 `rules.js` 的 `tokens` 中增加条目。
- 例：把反物质引擎（1.0）的命途设为「毁灭」、分类设为「衍生物」后，卡组构筑里不再出现它，图鉴/星穹数据库仍可查看。

## 自定义效果路径

无法用现有动作表达的效果，可以在卡牌编辑器「自定义效果」里点「自定义路径」新增；「AI 解析」遇到这类描述也会自动生成。数据上是一行带 `custom` 的 effect：

```json
{
  "when": "play",
  "action": "custom",
  "n": 1,
  "target": "chosen",
  "label": "若目标的生命值低于5，则抽2张牌",
  "custom": [
    {"do": "if", "cond": {"lt": [{"stat": "hp", "of": "target"}, 5]}, "then": [{"do": "draw", "n": 2}]}
  ]
}
```

- `label` 用于牌面显示，1–120 字；真正结算的是 `custom`。编辑器里展开「路径指令」可以直接查看和修改 JSON。
- 自定义指令由引擎解释器执行，不执行 JavaScript。指令按白名单递归校验，只允许：
  - 原语：动作表中的普通动作（不含仅随从登场的动作和 `custom` 自身），写成 `{"do":"strike","to":"target","n":2}`；需要目标时写 `to`；召唤写 `token`。
  - 控制：`if`、`forEach`、`repeat`、`let`、`add`、`delay`（`end` 本回合结束 / `nextStart` 下个己方回合开始）、`destroy`（摧毁一个非英雄单位）、`nop`。
  - 单位引用：`target`、`source`、`self`、`myHero`、`enemyHero`、`random*`，以及 `forEach` 的 `it`/`as`。
  - 选择范围与计数：`enemyMinions`、`enemyCharacters`、`allyMinions`、`allyCharacters`、`minions`、`characters`；`count` 还支持 `ownHand`、`enemyHand`、`ownDeck`、`enemyDeck`、`ownGrave`、`enemyGrave`。
  - 值表达式：`stat`（hp/max/atk/sh/burn/dot/shock/wind/crown/mana/cap）、`count`（可带 `where` 过滤）、`var`、`add`/`sub`/`mul`/`div`/`min`/`max`、比较运算、`and`/`or`/`not`、`exists`/`alive`，以及 `if` 值。
- 解析 API 的提示词、校验和示例以 `model.js` 与 `server/lib/parse.js` 为准；新增机制若需要现有原语之外的引擎能力，仍要修改 `model.js` 和 `engine.js` 并部署。
- 平衡估值会把自定义路径标记为「需人工复核」，不直接给出自动估价建议。

## 星穹数据库和删除卡牌

点「卡牌图鉴 → 星穹数据库」，可组合筛选类别、版本、派系、命途、特性、属性和敌人等级，也可以用空格分隔多个关键词。资料包括 101 个角色条目、174 个光锥、303 个敌人、16 个召唤物、4 张基础衍生牌和 9 张工坊传说牌。召唤物的版本与派系沿用来源单位，缺失的资料标为「未标注」。

点卡牌详情的「星穹资料」查看来源，从资料页的「关联卡牌」回到卡牌。基于资料创建的新卡保存来源标识，即使改名仍可跳转。

卡牌详情中可选择「删除卡牌」。删除和恢复都会先进入草稿，确认后在「修改草稿」中统一推送；已删除卡牌可在「牌库 → 已删除」恢复。删除以 `deleted: true` 记录，保留原始资料与卡牌编号，移出图鉴和对战可用牌池。预组和已保存卡组会临时选取相同命途、费用相近的可用牌补位，不改写保存的原始编号。编辑并重新保存卡组后按新配置生效。

## 创建新卡

从「卡牌图鉴」进入「星穹数据库」，按角色、命途或技能搜索。点击角色的「据此创建新卡」会复制该角色的随从模板。点击「查看技能」后，从具体技能创建的牌默认是法术，以技能名为卡名，沿用来源角色的命途和版本。也可以直接点「＋新卡」从空白模板开始。

创建时可修改卡名、版本、命途、类型和稀有度。切换类型时会重置攻防和动作。技能草稿只提供简单效果，按原文核对并自行调整。编辑器显示实时价值参考，命令行可对导出的牌库运行 `node tools/balance.cjs ./my-cards.json`。提交后自制牌追加到 `cards.json`，使用独立编号 10001–99999。

## 修改卡牌

在图鉴打开「编辑效果」，修改后点「存入草稿」。草稿只保存在当前浏览器，不会立即推送；可以连续修改多张卡。图鉴顶部的「草稿」按钮（也在「牌库 → 修改草稿」）列出全部草稿，支持逐张编辑、还原，最后点「统一推送」一次性写入 GitHub main。推送前可在确认页填写令牌和提交说明。

「用文字生成效果」按行解析固定句式。例如输入“登场：对一个敌方随从造成1点伤害。”，点击「解析并预览」。卡牌将以 `target=enemy` 选择敌方随从，动作是 `{"when":"play","action":"strike","n":1,"target":"chosen"}`。战斗读取动作，牌面由动作生成。直接手改 JSON 的 `text` 不会改变判定。若省略伤害目标，先用「打出目标」指定。复杂效果请使用动作列表。

「用文字生成效果」里还有「AI 解析」：它把输入文字和当前卡牌上下文发送到 `/astral-duel/api/parse`，由部署服务器调用宿主 DeepSeek 模型编译成 `effects`。返回结果仍由浏览器里的 `Forge.validateCard` / `Forge.applyEffects` 校验并渲染，因此与手动添加的动作走同一套规则。AI 解析只替换下方动作和打出目标，不改卡名、费用、攻防、关键词、特性、命途、分类等字段，也不会自动保存。现有动作无法表达的条件、计数、重复、延迟等会生成 `custom` 自定义路径；只有自定义指令也无法表达时才列为 warnings。请核对预览后再保存。

在「卡牌图鉴」选择一张牌，点「编辑效果」。费用、攻防、原效果数值和自定义动作会参与后续对局；特性用于标识和筛选；命途和分类影响构筑与图鉴归类。编辑时左侧显示牌面和预算参考。

- 当前卡牌没有原生特殊机制（`native:false`），效果由 `effects` 驱动；修改效果后牌面文字会随之更新。
- 通过「牌库」导入、拉取公开版或导出备份。未推送的草稿保存在当前浏览器；要全部恢复，进入「修改草稿」，或「牌库」清除本地变更。
- 服务器或 GitHub Pages 入口的「修改草稿」和「牌库」都提供「统一推送」；每次推送会把当前全部草稿合并为一次提交。服务器入口使用服务器管理员令牌，GitHub Pages 入口使用 GitHub fine-grained PAT。
- GitHub Pages 入口的统一推送会先做本地校验与远端 `cards.json` 比对；推送后由 GitHub Actions 再校验，校验失败时不会部署新页面。
- `cards.json` 是卡牌数据源；`rules.js` 存放预组、技能、关键词、衍生牌与结构索引；`model.js` 负责校验与渲染；`engine.js` 负责结算与 AI；`ui.js` 和 `game.css` 提供界面。
- 只有仓库写入者可以直接更新主分支。多人编辑时请先比对最新版本。

## AI 效果解析 API

`POST https://123.56.96.19:8080/astral-duel/api/parse`，请求体：

```json
{
  "text": "登场：对一个敌方随从造成2点伤害。",
  "card": { "type": "随", "target": "", "params": {} }
}
```

`card` 至少需要 `type`（`随` / `法` / `战`）；编辑器会发完整草稿对象，便于服务端用 `validateCard` 复核。

示例响应：

```json
{
  "ok": true,
  "target": "enemy",
  "effects": [{"when": "play", "action": "strike", "n": 2, "target": "chosen"}],
  "summary": "登场对一个敌方随从造成2点伤害。",
  "warnings": [],
  "provider": "deepseek-official",
  "model": "deepseek-flash"
}
```

- 服务端从 `model.js` 读取当前动作、触发时机与校验函数；模型返回的动作、触发、目标、数值、召唤物 token 以及自定义路径指令都按白名单递归校验；`card` 完整时再经过 `validateCard` 校验。现有动作无法表达的效果会返回 `action:"custom"` 的行（含 `label` 与 `custom`）；只有自定义指令也表达不了时才写入 `warnings`。
- 该接口公开、不需要令牌；按 IP 限流（当前 20 次 / 10 分钟，最多 2 个并发），避免消耗过多模型额度。错误响应为 `{ "ok": false, "error": "中文原因" }`。
- 前端遇到网络错误或接口返回 502/503/504 时会自动重试一次；服务端在宿主 `llm` 服务短暂未就绪时会等待约 1.2 秒。仍失败时页面会显示具体错误，可稍后再试。
- 默认优先使用 DSH 当前默认模型，不可用时回退到 `deepseek-official` / `deepseek-flash`；需要宿主提供 `llm` 服务。
- GitHub Pages 是静态站点，页面的「AI 解析」会跨域调用上面的公网接口；服务端对此接口返回 `Access-Control-Allow-Origin: *`。如果部署地址不同，可在页面里先设置 `window.__ASTRAL_DUEL_AI__ = "https://你的域名/astral-duel/api"` 覆盖默认接口根地址。

## 构建合理度参考

运行 `node tools/balance.cjs` 查看全牌池，也可运行 `node tools/balance.cjs 景元`、`node tools/balance.cjs 116` 或 `node tools/balance.cjs ./my-cards.json` 评估指定卡或导出的文件。图鉴和命令行共用 `balance.js`。

基础预算为 2 × 战技点 + 1。估值由攻防、关键词和效果加权相加。普通动作的估值权重在 `balance.js` 的 `action` 表中。持续能力按两次触发粗估。清场、洗牌和破坏衍生牌等特殊效果单独标记为需人工复核。

- 编辑器的估值区会直接给出「平衡建议」（费用、身材或效果数值的调整选项）。
- 图鉴「牌库」里的「平衡建议」按偏离预算程度列出前 60 张，点击可编辑。
- 命令行：`node tools/balance.cjs`（带建议列）、`node tools/suggest.cjs`（摘要）、`node tools/suggest.cjs --write`（写入 `balance-suggestions.md`）。
- 当前全量报告：`balance-suggestions.md`（由脚本生成，牌库变化后可重跑）。
- 服务器入口提交前会调用 `node tools/validate.cjs` 兜底；GitHub Pages 入口由浏览器校验并由 GitHub Actions 在推送后复核。平衡建议本身不阻断提交。

## 玩法

- 在大厅选择卡组和 AI 对手，点击「开始对战」。起手阶段点选要替换的牌，长按查看完整效果。
- 点手牌后选择打出，或把牌拖到场上。点亮边随从，再点金色高亮目标攻击。点英雄旁的圆形图标发动命途回响。左侧战场可查看或发动技能。
- 「我的卡组」支持新建、复制和编辑。职业牌足够的命途可组经典卡组，全部命途可自由构筑。
- 自组卡组与最近 50 局结果保存在浏览器本地。
- 图鉴可按版本、命途、类型、费用、稀有度筛选；详情页可展开「星穹铁道原技能」。

## 版本与源码

- 规则版本 1.0.0。
- `cards.json`：卡牌数据源（基础牌及毁灭试作）。
- `rules.js`：预组、命途回响、关键词、衍生牌与 `schema`。
- `model.js`：校验、渲染与安装。
- `engine.js`：战斗结算、施法、加冕、AI。
- `ui.js`、`game.css`：桌面和触屏界面。
- `tools/hsr/build.py`：从星穹铁道数据库生成卡牌；`tools/hsr/make_decks.cjs` 重建四副预组；`tools/hsr/enemy-index.json` 是敌人清单。生成需要外部 `hsr.sqlite`。
- `tools/suggest.cjs`：平衡建议报告；`tools/validate.cjs`：提交前牌库校验；`tools/build-site.cjs`：构建 GitHub Pages 静态产物；`tools/check-site.cjs`：校验 Pages 产物；`server/`：服务器入口与提交 API 的 DSH 宿主插件；`.github/workflows/`：Pages 部署与卡牌校验。
- `tests/duel.cjs`：快速回归，覆盖全部卡牌、命途回响、中立命途、分类与命途编辑、衍生物移出构筑、特性校验、自定义路径结算与 AI 对局；`tests/parse.cjs`：AI 解析结果的白名单清洗、别名、目标推断、自定义路径校验与提示词目录。

## GitHub Pages 模式

- 当前已启用（Source = GitHub Actions）。若在新仓库/新环境重现：仓库 Settings → Pages → Build and deployment → Source 选择「GitHub Actions」，然后运行 `Deploy GitHub Pages`；此后 `main` 每次 push 都会触发部署。
- Settings 里的「GitHub Pages Jekyll」「Static HTML」只是建议工作流模板；本项目使用自己的 `.github/workflows/pages.yml`，不需要再选模板。
- 本地构建 Pages 产物：`node tools/build-site.cjs`，结果在 `_site/`（只含游戏静态文件，已加入 `.gitignore`）。
- 构建后可用 `node tools/check-site.cjs` 检查入口文件、脚本、资源、牌库一致性，以及 `_site/` 是否只含站点文件。
- 直接提交：GitHub Settings → Developer settings → Personal access tokens → Fine-grained tokens → Generate new token；Repository access 只选 `SamFirefly096/astral-duel`，Repository permissions 只需 `Contents: Read and write`。把令牌填进页面的「统一推送」，令牌只存在当前浏览器（可选本标签页记住）。
- 提交路径：GitHub API（ref → blob → tree → commit → 更新 `main`），不经过本服务器；因此 `cards.json` 超过 Contents API 大小限制时仍可提交。
- 校验：`.github/workflows/pages.yml` 和 `validate.yml` 会在 push/PR 上运行 `node tools/validate.cjs cards.json`、`node tests/duel.cjs 4` 与 `node tests/parse.cjs`。
- 页面数据：GitHub Pages 入口从 `./cards.json` 载入；提交前会与 GitHub `main` 上的远端文件比对，页面过期会拒绝提交。

## 数据来源与许可

游戏文本、角色、敌人、光锥与图像版权归 **HoYoverse（米哈游）** 所有。本库为个人、非商业的同人卡牌设计资料整理，与 HoYoverse 无关联，也未获官方授权。

上游参考：

- [FortOfFans/HSRMaps](https://github.com/FortOfFans/HSRMaps)
- [Mar-7th/StarRailRes](https://github.com/Mar-7th/StarRailRes)
- [BiliGame 敌人一览](https://wiki.biligame.com/sr/敌人一览)
- 本地 `hsr-database/hsr.sqlite` 快照（4.8）
