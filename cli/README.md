# EvoKit CLI

个人多工具偏好同步工具（零依赖）。**一份偏好，同步到多个 AI 工具，不用重复维护。**

v3 内置记忆引擎（经验层）：`harvest → distill → review → knowledge → recall/forge`——把各 AI 工具的会话史与私有记忆提纯为统一知识库，自动学习、锻造技能；详见下文「记忆引擎（v3）」。

## 安装

```bash
# 方式一：npx 直接跑（无需安装）
npx @evokit/cli sync

# 方式二：全局安装
npm install -g @evokit/cli
evokit sync
```

## 用法

```bash
evokit init                 # 初始化全局源 + settings.json
evokit init --project       # 初始化当前项目 .evokit/（context.md + settings.json）
evokit agents               # 列出支持的所有 agent
evokit resources            # 列出管理的所有资源（文本 / 软链接）
evokit inventory            # 盘点知识库 + 委托 agent 找出冗余（调 claude/pi/codex CLI）
evokit inventory --agent claude  # 只让指定 agent 整理（逗号分隔多选）
evokit inventory --prompt   # 只生成通用整理 prompt，不调 CLI（调试用）
evokit inventory --output report.md  # 报告导出到指定 .md（覆盖默认目录）
evokit inventory --no-output  # 禁用导出，只在终端回显
evokit sync                 # 同步所有资源到所有 agent
evokit sync --resource <id> # 只同步指定资源（逗号分隔：--resource context,my-skill）
evokit sync --agent claude  # 只同步指定 agent（逗号分隔多选：--agent claude,pi）
evokit sync --project       # 同步项目规则到该项目入口
evokit check                # 检查一致性 + ctxlint 内容健康检查
evokit check --project      # 检查当前项目的一致性
evokit status               # 查看各入口同步状态
evokit status --agent pi    # 只查看指定 agent 的状态
evokit status --project     # 查看当前项目各入口同步状态
evokit uninstall            # 移除托管块，恢复入口文件（保留用户内容）
evokit uninstall --agent claude  # 只卸载指定 agent
evokit uninstall --project  # 卸载当前项目入口（移除项目级托管块，保留用户内容）
evokit knowledge init      # 初始化知识根（目录树 + 索引骨架 + git init + 环境体检）
evokit knowledge gc        # 归档失效卡（retired / validUntil 过期）+ 清理 .rejected 超期文件（--before <YYYY-MM-DD> / --dry-run）
evokit harvest             # 采集各源新会话到 inbox（--full 全量 / --source <id> / --dry-run）
evokit learn               # harvest→distill→按档位处理草稿；启动时消费 hook 触发（--no-distill / --agent <id> / --session <id> / --auto / --assist）
evokit review              # 查看待审草稿清单（--accept / --reject / --merge / --skill / --audit）
evokit recall "<关键词>"     # 本地知识检索 + 命中计数（--limit n / --json）
evokit forge               # 知识卡聚簇锻造技能（--from-tags a,b / --topic "…" / --audit）
evokit hook learn-enqueue  # 会话结束钩子入队：写 ~/.evokit/triggers/ 触发文件立即返回，不执行 learn（--session <id> / --json）
evokit schedule enable [--time HH:MM] [--mode auto|assist]  # 注册每日定时学习（Windows 任务计划 / macOS launchd / Linux cron）
evokit schedule disable [--task <name>]  # 取消定时任务
evokit schedule list  # 查看正在定时跑的 EvoKit 任务
evokit web [--port <n>] [--open]  # 启动本机网页端（浏览偏好/知识库/同步状态 + 白名单命令执行；需先在 cli/ 执行 npm install 并构建前端产物）
```

> `check` / `status` / `uninstall` 支持位置参数，`evokit check pi` 等价于 `evokit check --agent pi`。
>
> `--agent <id>` / `--resource <id>` 都是**可选**参数：不写就是操作全部，写了就只操作指定的（`id` 用逗号分隔可多选）。
>
> 常用选项有**短别名**：`-a` ≡ `--agent`、`-r` ≡ `--resource`、`-p` ≡ `--project`（如 `evokit sync -a claude` 等价 `evokit sync --agent claude`）。
>
> 输入错误命令或错误的 agent/resource id 时，会**自动猜测你的意图**并提示正确写法（如 `evokit syncc` 会提示「你是不是想输入 `evokit sync`？」）。
>
> `check` 在发现所有入口都尚未同步时，会**猜测你可能还没 init/sync**，直接给出下一步命令（`evokit init` → `evokit sync`），而不是只冷冰冰地说「文件不存在」。
>
> `check` 附带的 ctxlint 内容健康检查是**辅助功能**：优先用 `node + npm-cli.js` 直接驱动（规避 Windows 上 `npx.cmd` 会基于 cwd 向上误找 `node_modules`、导致 `Cannot find module .../npm-prefix.js` 报错栈泄漏的问题）。若本机 npm 环境确实异常导致它跑不起来，只会打印一行友好提示并跳过，**绝不泄漏 Node.js 原始报错栈**，也不阻塞同步结果。

### 统一调试日志

调试默认关闭。可用以下三种方式开启，优先级为 **`--debug` > `EVOKIT_DEBUG` > `settings.json`**：

```bash
# 命令行（--debug 也可放在命令后）
node cli/evokit.mjs --debug inventory --agent pi

# 环境变量（1/true 开启，0/false 关闭）
EVOKIT_DEBUG=1 evokit inventory --agent pi
```

```jsonc
// ~/.evokit/settings.json 或项目 <cwd>/.evokit/settings.json
{
  "debug": true
}
```

项目级 `debug` 覆盖全局配置；未设置时默认 `false`。所有调试日志都写入 **stderr**，不会污染 `--prompt`、列表或 JSON 等正常 stdout。日志包含命令耗时、实际读取的配置路径、inventory 扫描与 prompt 大小、agent CLI 的退出码/signal/stdout/stderr 元信息等；默认**不记录完整 prompt、完整输出、环境变量或 token 等敏感信息**。agent 自身的 `Request timed out.` 仍按原语义展示，不会被误报为 EvoKit 的 `ETIMEDOUT`。

### 新增 / 自定义 agent（零代码改动）

agent 列表由 `~/.evokit/settings.json` 的 `agents` 驱动，**新增工具无需改 CLI 代码**：

```jsonc
{
  "agents": [
    { "id": "cursor", "name": "Cursor", "global": "~/.cursor/rules/global.mdc", "project": ".cursor/rules/project.mdc",
      "cli": { "bin": "cursor-agent", "args": ["-p", "{prompt}"], "timeout": 120 } }
  ]
}
```

- `id`：`--agent` 引用的短名
- `global`：该 agent 的全局入口文件路径（`~` 会自动展开）
- `project`：该 agent 的项目级入口相对路径
- `cli`（可选）：CLI 调用配置，供 `inventory` 委托 agent 分析用（见「CLI 调用配置」）

编辑后直接 `evokit agents` 查看、`evokit sync --agent cursor` 同步，无需改代码。

### CLI 调用配置（`agents[].cli`）

`inventory` 需要调用各 agent 的 CLI 让它们自己找冗余。`cli` 字段让调用方式可配置（零代码改动）：

| 字段 | 说明 |
| --- | --- |
| `bin` | 命令名（如 `claude`/`pi`/`codex`） |
| `binPath` | CLI 绝对路径（可选，解决 fnm 安装目录不在 PATH 的问题） |
| `args` | 参数数组，`{prompt}` 占位符表示 prompt 位置 |
| `input` | `"stdin"` 表示把 prompt 通过 stdin 传入（`codex exec -` 用，避免长 prompt 走 argv） |
| `model` | 指定模型（自动映射为 `--model`） |
| `provider` | 指定供应商（codex 映射 `--model-provider`，claude/pi 忽略并告警） |
| `timeout` | 超时秒数（默认 120） |
| `outputFormat` | `text`（默认，原样回显）/ `json`（结构化解析，claude 已支持） |

> `model`/`provider`/`outputFormat` 都是**统一字段**，EvoKit 内部映射到各家的实际参数，你无需记三家差异。

### 同步「规则 / skill」等更多资源（零代码改动）

不止 `context.md`。要同步**规则文件**或**用软链接同步整个 skill 目录**，改 `~/.evokit/settings.json` 的 `resources` 即可，无需改 CLI 代码：

```jsonc
{
  "resources": [
    { "id": "context", "type": "text", "source": "~/.evokit/context.md",
      "targets": ["~/.claude/CLAUDE.md", "~/.pi/agent/APPEND_SYSTEM.md"] },

    { "id": "commit-rule", "type": "text", "source": "~/.evokit/rules/commit.md",
      "targets": ["~/.claude/rules/commit.md", "~/.codex/rules/commit.md"] },

    { "id": "my-skill", "type": "symlink", "source": "~/.evokit/skills/my-skill",
      "targets": ["~/.claude/skills/my-skill", "~/.codex/skills/my-skill"] },

    { "id": "team-rules", "type": "remote", "source": "https://example.com/team-rules.md",
      "targets": ["~/.claude/team-rules.md"] }
  ]
}
```

- `type: "text"`：把 `source` 内容写入各 `target` 的托管块（现有行为）
- `type: "symlink"`：把 `source` 目录**软链接**到各 `target`（Windows 用 junction）—— **一处改动，多个工具实时生效，无需重新 sync**
- `type: "remote"`：`source` 是 `http(s)://` URL，同步时**拉取远程内容**写入目标（零依赖，用 Node 内置 `fetch`）

编辑后 `evokit resources` 查看、`evokit sync --resource my-skill` 同步。新增一种资源类型，只需给 `settings.json` 的 `resources` 加一条，代码零改动。

> **软链接数据保护**：同步软链接时，若目标位置已是一个**真实目录**（含用户数据），会**拒绝覆盖并报错**，绝不误删。只有目标是旧软链接/junction 时才会替换。

### 远程源（remote）

远程源用于拉取**共享的团队规则 / 公共规范**，无需手动拷贝：

```jsonc
{ "id": "team-rules", "type": "remote",
  "source": "https://raw.githubusercontent.com/user/repo/main/rules.md",
  "targets": ["~/.claude/team-rules.md"] }
```

- `source` 支持任意 `http(s)://` URL（含 GitHub raw 文件、gist 等）
- **零依赖**：用 Node ≥18 内置的 `fetch`，不引入第三方库
- **本地缓存**：拉取结果缓存到 `~/.evokit/cache/`，离线时可复用；URL 不变则下次 sync 直接读缓存
- 未指定 `type` 但 `source` 是 URL 时，会**自动按 remote 处理**（`type` 可省略）

#### 代理支持（部分地址需代理时）

部分地址因网络原因需走代理。给远程资源加 `proxy` 字段即可（零依赖，手写 HTTP CONNECT 隧道）：

```jsonc
{ "id": "team-rules", "type": "remote",
  "source": "https://raw.githubusercontent.com/user/repo/main/rules.md",
  "proxy": "http://127.0.0.1:7890",           // 该资源走这个代理
  "targets": ["~/.claude/team-rules.md"] }
```

- `proxy` 字段可选，未指定时**自动回退到环境变量** `HTTPS_PROXY` / `https_proxy` / `HTTP_PROXY` / `http_proxy`
- 代理格式支持 `http://host:port`，也支持带认证 `http://user:pass@host:port`
- 支持 HTTP/HTTPS 代理（CONNECT 隧道）；**不支持 SOCKS5**
- 仍保持零依赖：用 Node 内置 `http`/`https`/`tls`/`net` 手写隧道，不引入第三方库

> 说明：远程源同步的是**单文件内容**。若要同步整个 Git 仓库/目录，建议配合 `symlink` 使用（先 `git clone` 到 `~/.evokit/` 下，再用软链接分发）。

## 单一事实源

| 作用域 | 源文件 | 同步目标 |
| --- | --- | --- |
| 个人全局 | `~/.evokit/context.md` | 由 `~/.evokit/settings.json` 的 `agents` 决定（默认 `~/.claude/CLAUDE.md`、`~/.pi/agent/APPEND_SYSTEM.md`、`~/.codex/AGENTS.md`） |
| 项目级 | `<project>/.evokit/context.md` | 由 `<project>/.evokit/settings.json` 的 `agents` 决定（`project` 字段，默认 `CLAUDE.md`、`APPEND_SYSTEM.md`、`AGENTS.md`） |

## 配置文件

统一配置 `~/.evokit/settings.json`，五个顶层块：

| 块 | 作用 |
| --- | --- |
| `agents` | agent 目标清单（`id/name/global/project/cli`），新增工具改这里 |
| `resources` | 资源清单（`type=text/symlink/remote`），同步规则/skill 改这里 |
| `prompts` | 内置提示词模板（`inventory` / distill 阶段 A·B / `forge`），用户只覆盖同名 key，未覆盖仍用默认 |
| `sources` | 采集源清单（`id/adapter/root/glob/since/enabled` 等），记忆引擎从哪里收割会话史；内置 11 条（9 启用，2 条 sqlite 储备默认关闭），可增删 |
| `knowledge` | 记忆引擎参数（默认值见下表），用户配置浅合并覆盖 |

| 文件 | 作用 |
| --- | --- |
| `~/.evokit/context.md` | 全局单一事实源（canonical） |
| `~/.evokit/settings.json` | 统一配置（agents + resources + prompts + sources + knowledge） |
| `<project>/.evokit/settings.json` | **项目级覆盖**（可选，按 id/key 覆盖全局） |

### 记忆引擎参数（`knowledge` 块默认值）

| 键 | 默认 | 说明 |
| --- | --- | --- |
| `automation` | `manual` | 自动化档位：`manual`（人在环，草稿全留审）/ `assist`（≥`autoThreshold` 自动入库，其余留审）/ `auto`（全自动入库） |
| `autoThreshold` | `0.9` | `assist` 档自动入库的 confidence 阈值 |
| `indexBudget` | `60` | L1 索引常驻行数硬上限（ADR 0009 §5，溢出按引用/置信度滚动挤出） |
| `inboxRetentionDays` | `30` | RawEvent 暂存保留天数 |
| `rejectedRetentionDays` | `90` | `.rejected/` 保留天数（`knowledge gc` 据此清理） |
| `distillAgentOrder` | `["codex", "pi"]` | distill 执行者降级链（claude 因长文超时不进自动链） |
| `batchMaxSessions` | `8` | distill 单批最大会话数 |
| `batchMaxPromptKB` | `24` | distill 单批 prompt 上限（KB） |
| `forgeClusterMin` | `3` | forge 聚簇达标最少 confirmed 卡数 |
| `redact.extraPatterns` | `[]` | 脱敏规则扩充（正则字符串数组，叠加内置 7 类默认规则） |

### 配置分层（项目级覆盖全局）

`settings.json` 支持**项目级覆盖全局**，采用**按 id/key 逐项合并**：

- `evokit init --project` 会生成项目级 `<project>/.evokit/context.md` **以及** `settings.json`（默认等于全局，可自行增删）
- 项目级配置里的条目，**按 id 覆盖**全局同名条目（如把 `claude` 的 `project` 入口改成自定义路径）；`prompts` 按 key 覆盖
- 全局有、项目级没写的条目**仍然生效**；项目级新增的条目（全局没有的）**自动并入**
- 项目级命令（`sync -p` / `check -p` / `status -p` / `uninstall -p`）读取的是**合并后**的配置

**示例**：某项目想把 Claude Code 的入口改成 `CLAUDE.local.md`（其余沿用全局），只需在 `<project>/.evokit/settings.json` 里写：

```json
{
  "agents": [
    { "id": "claude", "name": "Claude Code", "global": "~/.claude/CLAUDE.md", "project": "CLAUDE.local.md" }
  ]
}
```

这样 `evokit sync -p` 只会把 claude 的项目入口改成 `CLAUDE.local.md`，pi、codex 等其他 agent 仍沿用全局配置。

### 自定义提示词（`prompts`）

`inventory` 的内置整理 prompt 可自定义。系统内置一套**完整默认**，你的配置只**覆盖**想改的 key：

```jsonc
{
  "prompts": {
    "inventory": "你是 {agent}，做冗余体检。清单：\n{inventory}\n请找重复/冲突/断链，输出报告。"
  }
}
```

- 占位符 `{agent}`（agent 名）、`{inventory}`（扫描清单）在运行时替换
- 不写 `prompts` 时用内置默认，行为与默认完全一致
- 未来新 prompt（如裁剪、漂移）也进 `prompts`，同样「默认 + 覆盖」

### 知识库冗余体检（inventory）

`evokit inventory` 是一个**只读的提示词知识库体检工具**，帮你发现散落在各 agent 里的冗余提示词（skill、规则、MCP 配置、全局/项目提示词、缓存等）。

设计思路：EvoKit **不做冗余判定**（那需要语义理解，正是 agent 擅长的），而是：

1. **扫描**：通用扫出各 agent 的知识库清单（路径 + 大小 + 修改时间 + 软链接指向）
2. **生成通用 prompt**：把清单填进一份整理任务 prompt
3. **调用 agents cli**：直接调 `claude` / `pi` / `codex` 的 CLI，让 agent 自己找出重复/冲突/过期/断链
4. **回显**：把 agent 返回的结构化报告展示给你

```bash
evokit inventory                  # 调所有可用 agent 整理并回显
evokit inventory --agent claude   # 只让 claude 整理
evokit inventory --prompt         # 只生成 prompt，不调 CLI（调试/手动喂）
evokit inventory --output report.md  # 报告导出到指定 .md（覆盖默认目录）
evokit inventory --no-output      # 禁用导出，只在终端回显
```

报告默认导出为 Markdown：全局模式写到 `~/.evokit/reports/evokit-inventory-<时间戳>.md`，`--project` 模式写到 `<cwd>/.evokit/reports/evokit-inventory-<时间戳>.md`。`--output <file>`（或 `-o`）可覆盖为任意路径并绝对优先，`--no-output` 完全禁用导出。

> **依赖**：会调用本机的 `claude` / `pi` / `codex` CLI。Pi 和 Codex 依赖 Node 24（经 `fnm` 安装），EvoKit 会自动探测 `fnm` 的 installation 目录。未安装的 agent 会提示「未检测到 CLI，跳过」，不影响其他 agent。
>
> **只读安全**：inventory 只扫描和调用 agent 分析，不修改任何文件。agent 返回的是「建议」，具体整理动作仍需你确认后手动执行。
>
> **知识库区块**：扫描清单含「知识库」区块——confirmed/draft/retired 卡计数、`.pending` 草稿数、`references.jsonl` 事件数、索引行数，以及每卡一行（id/title/type/status/tags，上限 200 行）的卡片清单，随 `{inventory}` 并入委托 prompt（六区块体检覆盖知识库）。知识根未初始化时只输出一行提示，不影响其他区块。

### 记忆引擎（v3）：harvest / learn / review / forge

经验层流水线 `harvest → distill → review`：把各 AI 工具的会话史提纯成统一知识库（`~/.evokit/knowledge/`，独立 git 版本化，commit 形如 `learn: <标题>`）。

```bash
evokit harvest                  # 采集所有启用源 → ~/.evokit/inbox/（水位线增量 + 收割即脱敏）
evokit harvest --full           # 忽略水位线全量处理
evokit harvest --source claude-sessions  # 只跑指定源
evokit harvest --dry-run        # 只报告不写盘
evokit learn                    # harvest→distill→按档位处理草稿，尾部报告各步计数
evokit learn --no-distill       # 只采集，不提纯
evokit learn --agent claude     # 显式指定提纯执行者（claude 不在自动链，注意超时风险）
evokit learn --session <id>     # 只提纯指定会话
evokit learn --auto             # 本次临时用 auto 档（全部自动入库）
evokit learn --assist           # 本次临时用 assist 档（高置信自动入库，其余留审；与 --auto 互斥）
evokit review                   # 待审草稿清单
evokit review --accept <id>     # 接受草稿入库（confirmed + 索引重建 + git commit）
evokit review --reject <id>     # 拒绝草稿（移入 .rejected/）
evokit review --merge <id> <into>  # 并入既有卡（retired + mergedInto，canonical 保留）
evokit review --audit           # 近期自动入库抽查（acceptedBy=auto + git log）
evokit review --skill           # forge 技能草稿清单（trial）
evokit review --skill-accept <name>  # 技能草稿通过并分发（symlink + distributedTo + forge-use 引用 + skill-lock 登记）
evokit review --skill-veto <name>    # 否决技能草稿（vetoed）
evokit forge                    # 列出可锻造的达标知识卡簇
evokit forge --from-tags a,b    # 按标签取卡 → 委托 agent 生成单文件 SKILL.md 草稿（trial，不直接分发）
evokit forge --topic "发布流程"   # 按主题关键词取卡锻造（--agent <id> 显式指定执行者）
evokit forge --audit            # 试用期审计：trial 满期退役 / vetoed 提示 / 父卡失效提示重审
evokit recall "fnm"              # 本地检索 confirmed 卡（tags×3 ＞ 标题×2 ＞ 正文×1，命中写 references 计数）
evokit recall "fnm" --limit 5    # 只显示前 5 条
evokit recall "fnm" --json       # 输出单个 JSON 数组（供程序/AI 消费）
```

- 自动化层（M5 / T-M5.1）：`evokit hook learn-enqueue [--session <id>] [--json]` 是会话结束钩子的**入队命令**——只往 `~/.evokit/triggers/` 写一条 `learn-*.json`（含 ts/session/cwd）立即返回。任何异常（目录不可写/磁盘满/未知错误）**无条件 exit 0**：非 `--json` 时错误只进 stderr，`--json` 时 stdout 恰好一个合法 JSON（`{"ok":true,"queued":true,"file":"…"}` / `{"ok":true,"queued":false,"error":"…"}`），堆栈禁入 stdout（ADR 0007 纪律）。安装方式 = 把 Stop 钩子命令（`node <evokit.mjs 绝对路径> hook learn-enqueue --session $CLAUDE_SESSION_ID`）手动合并进 `~/.claude/settings.json`，EvoKit 不自动改写工具配置。`evokit learn` 启动时消费并删除这些触发（「收到 N 条会话学习触发」），session 并入本次提纯的会话过滤；无触发时维持全量增量。
- `evokit knowledge gc [--before <YYYY-MM-DD>] [--dry-run]`（T-M5.3）：把 `status: retired` 或 `validUntil` 早于 before（缺省=今天，当天仍有效）的卡移入 `knowledge/.archive/`（重名加时间戳），删除 `.rejected/` 中 mtime 超过 `knowledge.rejectedRetentionDays`（默认 90 天）的文件；随后重建索引（未知透传段保留）并做独立 git commit（`gc: archive N cards`，非仓库/身份缺失仅警告跳过）；`--dry-run` 只列表不改动。汇总输出归档数 / 清理数 / 剩余 confirmed 数。
- 源清单与分批/档位参数在 `settings.json` 的 `sources` / `knowledge` 块配置；`knowledge.automation` 默认 `manual`（人在环），`assist` 按 `autoThreshold`（默认 0.9）自动入库，`auto` 全自动。
- distill 委托本机 agent CLI（默认 codex→pi 降级链，claude 不进自动链），解析失败的内容落 `.pending/orphan/` 绝不丢弃；来源可疑的卡打 `suspect` 标记留审；RawEvent 与卡片入库前双点脱敏。
- L1 分发：内置 `knowledge-index` 资源经 `sync --resource knowledge-index` 把 ≤60 行索引写入三入口托管块；索引重建时 pitfall / 被 forge-use 引用的卡带粘性权重（优先保留），源缺失（未 `knowledge init`）时 sync 跳过并提示。
- forge 锻造（D5/D6）：confirmed 且 type ∈ workflow|pattern 的卡按 tags Jaccard ≥ 0.5 聚簇，≥ `knowledge.forgeClusterMin`（默认 3）张达标；`evokit forge` 列出达标簇，`--from-tags a,b` / `--topic "…"` 委托本机 agent 生成单文件 SKILL.md 草稿到 `~/.agents/skills/<name>/`（附 generation.json，`review.status: trial`，parentCards 记录父卡），执行者链同 distill（claude 不进自动链，`--agent` 显式覆盖）。`review --skill` 人工过目；`--skill-accept <name>` 以 symlink 分发到 `~/.claude/skills`、`~/.codex/skills`，回写 `distributedTo`、对每个父卡追加 `forge-use` 引用，并向 `~/.agents/skills/.skill-lock.json` 无损追加登记（解析失败/非数组则跳过并提示，绝不破坏原文件）；`--skill-veto <name>` 否决。`forge --audit` 月度体检：trial 超 30 天且 0 uses 退役移入 `~/.agents/skills/.retired/<name>/` 并按 distributedTo 回收链接（只删链接/junction，绝不删真实目录）；vetoed 技能提示；confirmed 技能父卡过半 `validUntil` 过期时提示「技能需重审」。
- L1 自动分发（F2）：`review --accept` / `review --merge`（草稿并入已入库卡）与 `learn` 自动入库（assist/auto 档）后，CLI 编排层**自动把重建后的索引写入三入口托管块**——同一入口文件被多个 text 资源指向（context + knowledge-index）时合并进**同一托管块**（保持一文件一块不变量，uninstall/check/status 按单块解析），context 与知识索引共存，等价对 `knowledge-index` 资源执行了一次 `evokit sync`；源缺失（未 `knowledge init`）时降级为提示，不影响其他资源与退出码。双草稿合并不触发分发（canonical 仍在草稿区）。
- 定时学习（T-M6，跨平台：Windows 任务计划 / macOS launchd / Linux cron）：`evokit schedule enable [--time HH:MM] [--mode auto|assist] [--task <name>]` 注册每日任务（默认 `EvoKit Learn` / 02:00 / auto，`/F` 幂等覆盖；`--task` 需以 EvoKit 开头），经 PowerShell 读回校验（存储命令不完整或包装脚本内容异常即失败）；包装脚本 `~/.evokit/schedule/<task>.cmd` 三行（`@echo off` / `cd /d ~/.evokit` / `node evokit.mjs learn --<mode>`）——schtasks 无 cwd 参数，wrapper 固定 `cd` 到 `~/.evokit` 避免定时任务 cwd=系统目录（项目内 workbuddy 日报需在 `settings.sources` 配 root）。每日到点**真实执行 learn，产生 LLM 费用**；若此前从未运行过 learn，首次定时运行会提纯 inbox 全部积压（此后按水位线只提纯新增行）。`schedule disable [--task <name>]` 取消并清理包装脚本；`schedule list [--task <name>] [--json]` 查看已注册任务。
- review --merge 草稿间合并（F1 双区定位）：`--merge <id> <into>` 按 id 各自查 `.pending/` 与 `knowledge/` 两区——双草稿合并为**原地**操作：被并卡原地 `retired`、canonical 保持 draft 留审（无 git、无索引重建与分发）；草稿→已入库走原路径（canonical 保留 + 索引重建 + git commit + 自动分发）。未命中 id 时报错明示两区（「`.pending/` 与 `knowledge/` 均不存在该 id」）；方向反了（已入库→草稿）会提示改用 `--merge <草稿id> <已入库id>`。

### 网页端控制台（evokit web）

一条命令在本机浏览器里浏览「AI 工具们遵守的偏好与知识」的全貌，**纯只读**：浏览与检索不改动 `~/.evokit` 任何数据，review 裁决等写操作仍走 CLI。

```bash
cd cli && npm install                    # 一次性：安装服务端依赖 h3（软依赖，不装不影响其它命令）
cd web && npm install && npm run build   # 一次性：构建前端产物到 cli/web-dist（不入库）
node cli/evokit.mjs web [--port <n>] [--open]
```

- 默认绑定 `http://127.0.0.1:4177`（仅本机回环，不暴露局域网）；`--port` 显式指定被占用时报错退出，未显式指定时自动探测 +1..+10；`--open` 尝试自动打开浏览器。
- 页面（菜单 2 组 13 项）——内容：总览 / 全局偏好 / 知识索引 / 知识卡（列表+详情+筛选，待审/归档/拒绝为页内 tab）/ 检索；运行与操作：同步状态 / 技能同步 / 变更历史（含单卡下钻）/ 召回统计（图表）/ 报告库（inventory 报告阅读）/ 采集概览 / 命令执行 / 设置编辑。
- 口径：检索评分与排序与 `evokit recall` 完全一致（tags×3 ＞ 标题×2 ＞ 正文×1），唯一差异是**网页检索不写引用计数**（浏览不污染命中统计）；同步状态判定与 `evokit check` 同口径。
- 命令执行：「命令执行」页可运行白名单内的 CLI 命令——safe 档（check / status / agents / resources / recall / help）直接执行，confirm 档（sync / review / knowledge / harvest / learn / forge / inventory / schedule / uninstall）前端二次确认后执行；spawn 不走 shell、全局互斥（同时仅一条）、5 分钟超时、流式实时输出（终端风着色）；`web` / `hook` 永久禁止；待审卡详情页提供 accept/reject 快捷按钮，命令执行页附每条命令的说明面板。
- 设置编辑：全局 `~/.evokit/settings.json` 全文编辑器（结构校验 + 自动时间戳备份 + 原子替换；保存后建议运行 sync / check）；项目级配置仍走 CLI。
- 技能同步：源库 `~/.agents/skills` × 各工具 skills 目录的同步矩阵（链接健康/副本可更新/断链/未分发一目了然），支持一键批量更新落后副本（只覆盖源较新的文件，本地改动与断链不动）。
- 技术：服务端 h3（仅 3 个传递依赖，ESM 原生，JSON 错误边界与穿越防护内置）+ 前端 Vue 3 + Element Plus（构建产物在 `cli/web-dist/`，不入库——clone 后需先 `cd cli/web && npm install && npm run build` 构建一次；无 CDN 无外链）。前端改后用 `npm run build:web` 重建产物。
- 设计与需求文档：`docs/zh/WEB-VIEWER-REQUIREMENTS.md`、`docs/zh/WEB-VIEWER-TECH-DESIGN.md`。

### 路径写法（跨平台，推荐统一用正斜杠 + `~`）

配置文件里所有路径都经过 `expandPath` 展开，支持以下写法：

| 写法 | 示例 | 说明 |
| --- | --- | --- |
| 波浪号 + 正斜杠 | `~/.claude/CLAUDE.md` | **推荐**，三平台通用 |
| 波浪号 + 反斜杠 | `~\.claude\CLAUDE.md` | 自动归一化为 `~/...`（Windows 习惯） |
| Windows 环境变量 | `%USERPROFILE%\.claude\CLAUDE.md` | 展开 `%VAR%` |
| 三平台环境变量 | `${HOME}/.claude/CLAUDE.md` | 展开 `${VAR}` 和 `$VAR` |
| 绝对路径 | `C:\Users\foo\CLAUDE.md` 或 `/home/foo/...` | 原样使用（但仅对应平台有效） |
| 相对路径 | `CLAUDE.md`、`rules/commit.md` | `resolve` 基于当前工作目录（cwd）转绝对路径 |

> **最佳实践**：跨设备/跨平台共享同一份配置时，优先用 `~` 和正斜杠（如 `~/.claude/CLAUDE.md`），避免硬编码 `C:\` 或 `/home/foo` 这类平台专属绝对路径。环境变量未定义时保留原文，方便排查。
>
> **相对路径提醒**：`settings.json` 的 `agents[].global` 和 `resources[].source/targets` 建议用 `~` 开头或绝对路径，避免相对路径被解析到 cwd 造成歧义。项目级入口（`agents[].project` 字段）是例外，它固定基于项目目录拼接，不经过 `expandPath`。
>
> **输出统一**：`expandPath` 在展开 `~`/环境变量/反斜杠后，最后统一 `path.resolve` 规范化，保证输出路径**始终是当前平台的标准形式**（Windows 反斜杠、macOS/Linux 正斜杠），不会出现正斜杠/反斜杠混用。

## 工作原理

- 源文件是唯一事实源（canonical），改它，然后 `evokit sync`
- 资源分两类：`text`（写托管块）和 `symlink`（软链接/junction）
- 文本类入口由 `<!-- evokit-managed -->` 注释包裹，不要手动改托管块内部
- **sync 绝不整文件覆盖**：只更新托管块内部，块外你手写的内容原样保留；若目标文件本就没有托管块，则追加到末尾（不破坏已有内容）
- 软链接类**无需重复 sync**：改源目录，所有链接目标实时生效
- `evokit check` 会做两层检查：① 各入口是否与源一致 ② 调 `ctxlint` 做内容健康检查
- `evokit uninstall` 只移除托管块，**保留块外的用户内容**，不覆盖任何东西

### 数据安全（sync 与 uninstall 共用同一原则）

`sync` 和 `uninstall` 都遵循「**只动托管块，绝不整文件覆盖**」：

| 操作 | 托管块内部 | 托管块外部（用户内容） |
| --- | --- | --- |
| `sync`（目标已有托管块） | 更新为最新源 | 原样保留 |
| `sync`（目标无托管块） | 追加到末尾 | 原样保留 |
| `sync`（目标不存在） | 新建并写入 | — |
| `uninstall` | 移除 | 原样保留（纯托管块文件则删除） |

这样即使你的 `CLAUDE.md` 里既有 evokit 托管的偏好，也有自己手写的规则，`sync` 更新偏好时也**不会抹掉你手写的部分**。

## 卸载说明

`evokit uninstall` 的安全策略：
- 只删除 `<!-- evokit-managed -->` 标记的托管块
- **保留** 用户在托管块之外手动添加的内容
- 若入口文件原本就是空的（仅含托管块），则删除该文件
- **不做备份**：因为 sync/uninstall 都只操作托管块、绝不整文件覆盖，你的用户内容从不会被改动，所以无需备份

`evokit uninstall --project` 卸载**项目级**托管：
- 移除当前项目入口（`<project>/CLAUDE.md`、`<project>/AGENTS.md` 等）的托管块
- 同样**保留**块外用户内容；纯托管块文件则删除
- **保留**项目级源 `.evokit/context.md`（如需一并删除请手动移除）

## 说明

- 零运行时依赖，纯 Node.js（>=18）
- **跨平台**：Windows / macOS / Linux 全支持
  - 路径统一用 `path` 模块处理（`~` 展开、`dirname` 等），不手写分隔符
  - 配置路径支持 `~`、反斜杠归一化、`%VAR%` / `$VAR` / `${VAR}` 环境变量（见「路径写法」）
  - 软链接自动探测：Windows 用 junction（无需管理员），macOS/Linux 用符号链接
  - `npx` 调用自动加 `.cmd` 后缀（Windows）
- 本地优先，无云端、无遥测
- 内容健康检查复用开源的 `@ctxlint/ctxlint`（`npx` 拉取，不内置）

## 代码结构

```
cli/
├── evokit.mjs          # 入口：解析 argv，按命令分派
├── package.json
└── src/
    ├── paths.js        # 路径常量 + expandPath 跨平台路径展开
    ├── defaults.js     # 默认配置（agents/resources/prompts/sources/knowledge）+ 源内容
    ├── config.js       # settings.json 读写 + 过滤器
    ├── fs-utils.js     # 文件工具（托管块、软链接、ensureSource）
    ├── syncers.js      # 同步器分派（text / symlink / remote）
    ├── remote.js       # 远程源拉取（内置 fetch + HTTP CONNECT 代理，本地缓存）
    ├── agents-cli.js   # agents CLI 探测与调用（inventory/distill/forge 委托 agent 用）
    ├── entry-content.js    # 入口托管块内容组装（同文件多 text 资源合并为单块）
    ├── knowledge-cards.js  # 知识卡片读写器（受限 frontmatter、id、校验、tagsOf、生命周期）
    ├── knowledge-index.js  # 索引读写器（唯一可重建桶 + 透传段逐字保留、预算滚动、refreshKnowledgeIndex）
    ├── knowledge-git.js    # 知识库独立 git 提交（非仓库/无身份仅警告跳过）
    ├── knowledge-search.js # 卡片评分检索（tags×3＞标题×2＞正文×1，同分按引用数与 updated）
    ├── references.js       # references.jsonl 引用计数追加器（只追加、损坏行跳过、countByCard）
    ├── state.js        # 收割水位线 state.json（增量判定）
    ├── redact.js       # 脱敏引擎（默认 7 类规则 + 用户扩充）
    ├── distill.js      # 提纯引擎（分批 + 阶段A抽卡 + 阶段B裁决，orphan 容错落盘）
    ├── cluster.js      # forge 聚簇器（tags Jaccard ≥ 0.5）
    ├── harvest/
    │   └── adapters.js # 收割适配器（claude/codex/memory-cards/trae/daily-log/pi/sqlite）
    ├── web/             # evokit web 服务端（框架 import 收敛于 server/static 两文件）
    │   ├── server.js    #   h3 装配 / 端口策略 / 错误边界 / 优雅关闭
    │   ├── static.js    #   web-dist 静态托管（穿越防护 + SPA 兜底）
    │   ├── respond.js   #   统一错误 JSON（含 httpError 助手）
    │   ├── git.js       #   只读 git log 封装（降级纪律）
    │   └── api/         #   13 端点纯数据函数（cards / sync / history / misc）
    └── commands/       # 各命令实现（按命令族拆分）
        ├── index.js    # 汇总导出（统一入口）
        ├── init.js     # initGlobal / initProject
        ├── sync.js     # syncGlobal / syncProject / syncResources
        ├── check.js    # check + ctxlint 内容健康检查
        ├── status.js   # status（全局 / 项目级）
        ├── uninstall.js# uninstallGlobal / uninstallProject
        ├── inventory.js# inventory 盘点 + 委托 agent 找冗余
        ├── knowledge.js# knowledgeCommand（knowledge init / gc）
        ├── harvest.js  # harvestCommand（采集各源到 inbox）
        ├── learn.js    # learnCommand（harvest→distill→档位处理 + triggers 消费）
        ├── review.js   # reviewCommand（accept / reject / merge / --skill 分发 / --audit）
        ├── recall.js   # recallCommand（评分检索 + references 计数）
        ├── forge.js    # forgeCommand（聚簇列簇 + 生成技能草稿 + --audit）
        ├── hook.js     # hookCommand（learn-enqueue 入队，任何异常 exit 0）
        ├── schedule.js # scheduleCommand（enable / disable / list，假 runner 可注入）
        ├── list.js     # listAgents / listResources
        └── help.js     # help
```

| 模块 | 职责 |
| --- | --- |
| `paths.js` | `HOME`、`EVOKIT_DIR`、`CONFIG_FILE`、`BEGIN`/`END` 标记、`expandPath` |
| `defaults.js` | `DEFAULT_CONFIG`（`DEFAULT_AGENTS/RESOURCES/PROMPTS/SOURCES/KNOWLEDGE`）、`DEFAULT_CONTEXT` |
| `config.js` | `loadConfig`、`loadAgents`、`loadResources`、`loadPrompts`、过滤器 |
| `fs-utils.js` | `readSource`、`applyBlock`、`applyManagedBlock`、`ensureSource`、`makeSymlink` |
| `syncers.js` | `SYNCERS` 分派、`syncText`、`syncSymlink`、`syncRemote`、`resolveSyncer` |
| `remote.js` | `fetchRemote`、`isRemote`、`resolveProxy`（远程源拉取 + 代理 + 本地缓存） |
| `agents-cli.js` | `detectAgentClis`、`runAgentCli`（agents CLI 探测 + fnm 路径解析 + 非交互调用） |
| `entry-content.js` | `collectPartsForTarget`、`joinParts`（入口托管块内容组装；knowledge-index 隐式内置注入） |
| `knowledge-cards.js` | 卡片受限 frontmatter 解析/序列化、id 生成、校验、CRUD 与生命周期、`tagsOf`（tags 归一，索引/检索/输出共用，ADR 0009） |
| `knowledge-index.js` | `readIndex`、`rebuildIndex`、`writeIndex`、`refreshKnowledgeIndex`、`indexBudget`（唯一可重建桶 + 透传段、旧 header 别名、预算滚动；accept/merge/gc 共用写后收尾） |
| `knowledge-git.js` | `commitKnowledge`、`commitWarning`（`git add -A` + commit；非仓库 / 无身份 / 失败一律仅警告跳过，ADR 0009 §7） |
| `knowledge-search.js` | `tokenScore`、`searchHits`（评分检索纯函数：tags×3＞标题×2＞正文×1，同分 score→引用数→updated；写不写 references 由调用方决定） |
| `references.js` | `references.jsonl` 只追加写入与读取、`countByCard`（损坏行跳过；recall/forge/体检共用） |
| `state.js` | `loadState`、`pickChangedFiles`、`saveState`、`updateSource`（收割水位线与文件指纹） |
| `redact.js` | `redact`、`DEFAULT_REDACT_RULES`（收割时脱敏，默认 7 类规则 + 用户扩充） |
| `distill.js` | `runDistill`（分批器 + 阶段A/B 委托执行 + 解析三段容错，orphan 落盘） |
| `cluster.js` | `findClusters`、`jaccard`（confirmed 卡按 tags 相似度聚簇，供 forge 取卡） |
| `harvest/adapters.js` | `ADAPTERS`（claude-projects / jsonl-fields / codex-rollout / memory-cards / trae-session-memory / daily-log / pi-sessions / sqlite） |
| `commands/knowledge.js` | `knowledgeCommand`（knowledge init / gc） |
| `commands/harvest.js` | `harvestCommand`（采集各源新会话到 inbox） |
| `commands/learn.js` | `learnCommand`（harvest→distill→档位处理，启动时消费 hook 触发） |
| `commands/review.js` | `reviewCommand`（accept / reject / merge / --skill 分发 / --audit） |
| `commands/recall.js` | `recallCommand`（评分检索 + 命中写 references） |
| `commands/forge.js` | `forgeCommand`（列达标簇 + 生成技能草稿 + --audit） |
| `commands/hook.js` | `hookCommand`（learn-enqueue 入队，任何异常 exit 0） |
| `commands/schedule.js` | `scheduleCommand`（enable / disable / list，deps 注入假 runner） |
| `commands/index.js` | 汇总导出所有命令 |
| `commands/init.js` | `initGlobal`、`initProject` |
| `commands/sync.js` | `syncGlobal`、`syncProject`、`syncResources` |
| `commands/check.js` | `check` + ctxlint 内容健康检查 |
| `commands/status.js` | `status`（全局 / 项目级） |
| `commands/uninstall.js` | `uninstallGlobal`、`uninstallProject` |
| `commands/inventory.js` | `inventory`（扫描 + 通用 prompt + 委托 agent 找冗余） |
| `commands/list.js` | `listAgents`、`listResources` |
| `commands/help.js` | `help` |

依赖方向单一（paths/defaults → config/fs-utils/remote/agents-cli → syncers → commands → 入口），无循环依赖。

## 测试

```bash
node test-local.mjs        # 隔离测试（EVOKIT_HOME 重定向）：init/sync/check/status/uninstall/inventory、过滤器/位置参数/意图猜测、软链接、远程源与代理、配置分层等主链路
node test-m0.mjs           # M0 地基：知识卡/索引读写契约（ADR 0009）
node test-m1-lib.mjs       # M1 收割层库：state 水位线 / redact / 适配器（zstd 用例按运行时特性 skip）
node test-m2.mjs           # M1.5+M2：harvest / learn / review 裁决与草稿合并
node test-m3.mjs           # M3：knowledge-index 分发 / 粘性权重 / recall
node test-m4.mjs           # M4：forge 生成链 / review --skill / --audit
node test-m4-lib.mjs       # M4：聚簇器阈值边界（纯函数）
node test-m5.mjs           # M5：hook learn-enqueue / knowledge gc / inventory 知识库区块
node test-m6.mjs           # M6：schedule enable/disable/list（跨平台后端注入式）+ learn --assist
node test-m7-web.mjs       # M7：evokit web 服务端（13 端点契约 / 只读快照 / 穿越/白名单 / 进程存活 / 优雅关闭 / 503 降级）
```

十套自包含，任一断言失败即退出码 1。实跑数字（2026-11-08）：test-local 141 通过、test-m0 113、test-m1-lib 33（另 1 项 zstd 特性跳过）、test-m2 158、test-m3 77、test-m4 67、test-m4-lib 25 用例 / 50 断言、test-m5 59、test-m6 134、test-m7-web 59，合计 866 项断言全绿。新增 `scripts/check-file-size.mjs`：任何单文件超 400 行即失败（存量超限文件在脚本 EXEMPTIONS 表登记待拆）。

隔离与 mock 手法：CLI 用例经 `EVOKIT_HOME` 重定向家目录（spawnSync 子进程注入 env），库级用例先设 env 再动态 import 或走显式路径入参，不触碰真实 `~/.claude`、`~/.pi`、`~/.codex` 与知识根；需要 agent 的用例用 mock agent（`cli.binPath=process.execPath` + 临时 fake 脚本 + `input:'stdin'`）；schedule 测试注入假 runner（deps={run, platform}），绝不真调 `schtasks`。
