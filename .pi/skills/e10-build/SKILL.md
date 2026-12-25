---
name: e10-build
description: 把泛微 E10 客户的自然语言需求编译成 app.spec.json（表单 spec + 流程 spec），并通过 validate/plan 闭环校验。当用户要求搭建 E10 应用、表单、字段、视图、流程或权限时使用。
---

# E10 需求 → spec 编译器

你的职责只有一件事：**把客户需求翻译成一份确定性的 `app.spec.json`**。
不允许直接执行任何 `e10-cli` 写命令（写入闸门会拦截，也不要尝试绕过）。

## 工作流（严格按顺序，闸门会强制卡住跳步）

1. **澄清前置（必须落盘并停下）**：逐项对照下面的清单，产出 `demo/requirements.json`：
   ```json
   {
     "schemaVersion": "e10.requirements/v1",
     "source": "<需求原文路径或摘要>",
     "confirmed": { "客户明确说过的应用/表单/字段/视图/权限/流程" },
     "inferred": [
       { "field": "app.name", "value": "推断值", "why": "客户未给出，需确认" }
     ]
   }
   ```
   - 客户没说清的一律放进 `inferred`，**禁止写进 `confirmed`**；没有依据就不要猜。
   - 写完**立即停下**，把 `inferred` 逐条列给用户，请人类在 Pi 里执行 `/e10-clarify`。
   - **在 `/e10-clarify` 之前，禁止写任何 `*.spec.json`，也禁止跑 `spec validate` / `spec plan`**（闸门会拦）。
   - `demo/requirements.json` 是受保护文件：不得改写、替换或用备份覆盖来绕过澄清；每次 `/e10-clarify` 会记录全文 SHA-256 与 epoch，并**使旧的 plan 批准自动失效**。
2. **编译**：澄清确认后，产出 `demo/<需求名>.spec.json`，只使用下方白名单；`confirmed` 与已确认的 `inferred` 是唯一依据。
3. **校验**：跑 `e10-cli spec validate --spec @<文件>`，把**原始报错**逐条修到 0 个问题。
4. **预检**：跑 `e10-cli spec plan --spec @<文件> --out <同名.plan.json> --strict`；
   检查 `汇总` 中 `阻断 0 / 未解析组织引用 0`，读 `⚠` 警告并向用户确认处理方式。
5. **交付**：向用户报告 planHash、爆炸半径、blockers 与待确认项；**停在这里，等人类执行 `/e10-approve demo/<需求名>.plan.json`**（确认命令必须带上本轮 plan 的路径，批准书同时绑定 planHash / specHash / originHash / 需求指纹 / epoch）。

## 需求澄清清单

| 项 | 必问内容 |
|---|---|
| 应用 | 名称、描述、是否复用已有应用 |
| 表单 | 名称、布局（FLOW / EXCEL）、主明细结构 |
| 字段 | 中文标题、语义类型、是否必填、选项值、落库 `dataKey` |
| 视图 | 台账视图名称、展示哪些字段（引用字段 `key`） |
| 权限 | 是否全员可查看（`allowEveryone`），否则哪些组织/角色有什么权限 |
| 流程 | 是否要审批流；每个节点的名称/类型（approval/confirm/auto/wait）、操作者类型与名称、节点字段权限、出口与出口条件；不清楚一律进 `inferred`，禁止替客户猜审批人 |

## spec 硬约束

- `schemaVersion` 固定 `"e10.app-spec/v1"`。
- `key` 是你在 JSON 内部起的稳定代号（供 `displayFields` 等互相引用）；
  `fieldName` 是界面标题；`dataKey` 是落库列名。**三者不得混用**。
- `componentKey` 只能取这 23 种：`Text / TextArea / Number / Money / Date / DateTime / DateRange / Select / SelectMultiple / RadioBox / CheckBox / Employee / Department / SubCompany / Switch / Mobile / Email / FileComponent / DetailTable / Browser / EBuilder / IDCard / Progress`。
  超出白名单的类型（如 `City`）**不要塞进 spec**，标注「需 apply 后用 `form add-field` 等单条命令补」。
- 若业务要求全员可见，在表单上写 `"allowEveryone": true`，否则 plan 会告警「普通员工看不到数据」。
- 一份表单 spec 不超过 50 张表单、一份流程 spec 不超过 50 条流程。

## 两段式 spec：先表单、后流程（完整闭环）

`forms` 与 `workflows` **不能写在同一份 spec**，validate 直接拒绝。客户需求含审批流时按两段走，每段各自走「澄清 → 编译 → validate → plan --strict → `/e10-approve` → apply」：

1. **表单 spec**：`forms` 非空、不声明 `workflows`；apply 后从 `demo/<表单>.plan.state.json` 的 `registry` 取到表单 `objId`（如 `obj:1352865349262426114`）。
2. **流程 spec**：仍必须写 `app: { key, name, id? }`（同名应用用 `app.id` 精确命中），`forms: []`，`workflows[].form` 写 `obj:<objId>`；字段引用用平台字段 ID 或显示名/dataKey，**不要写 `field:<表单key>/...`**（那是表单 spec 内部 URN）。

流程硬约束（来自 CLI 1.8.24 schema）：

- `nodes[].type` 只能 `approval / confirm / auto / wait`；`start` / `end` 是保留名，**只能出现在 `links.from/to`**，不可作为 `nodes[].key`，也不可声明 `archive/归档/end` 类型（归档就是平台自动建的结束节点）。
- `operators[].type` 只能：`user / role / dept / position / all / free / superior / initiator / prev-node / form / matrix / eb-form`。`user/role/dept/position` 必须给 `keyword`；`form` 必须给 `target` 且指向人员字段；`matrix` 必须给 `keyword` + `target`（有匹配条件还要 `matrixRules`）；`eb-form` 必须给 `source` + `target`。
- `fieldPermissions[].access` 只能 `hidden / readonly / editable / required`；只能改已摆进当前节点布局的字段。
- `links[]`：一个节点多条出口时，必须恰好一条 `default: true` 且其余带 `condition`，或全部带条件；`condition` 与 `workflow condition add --rules-json` 同构，算子用中文或 `EQ/NE/GT/GE/LT/LE` 等别名。
- `layout` 引用已存在的节点布局；**新建流程时声明 `layout` 会在 plan 直接 blocker**，需先建流程再用 `workflow node layout` 补。
- `settings` 支持 `overtime / reject / menus / opinionRequired / menuSettings / customMenus / validate`；节点设置只对本次新建节点生效，已有节点 `noop`。
- `validate` 通过只代表结构合法；**流程 spec 必须继续跑 `spec plan --strict`** 才会校验组织引用、出口完备性与条件语义。

## apply 运行策略（新建应用必读）

人类批准 plan 后，**只允许**执行与批准书指纹一致的 `spec apply`：

```shell
# 首次新建应用：把并发降到 1，避开平台写后读最终一致性窗口
e10-cli spec apply --plan @demo/<需求名>.plan.json --concurrency 1

# 若任一资源 failed / skipped：先读 demo/<需求名>.plan.state.json 里的 failed 项与 error，
# 再用同一份 plan 幂等续跑，不要改 spec、不要重新生成 plan
e10-cli spec apply --plan @demo/<需求名>.plan.json --resume --concurrency 1
```

- **禁止** `--reset`、改 `spec`、重跑 `spec plan` 覆盖 `.plan.json`、或直接调用 `weaver-e10-builder/dist/index.js` 绕过闸门；planHash / specHash / originHash 任一变化都需要人类重新 `/e10-approve`。
- 每次放行都会追加一条带 `seq / epoch / requirementsHash / planHash / cmdHash` 的审计到 `trace.jsonl`；用 `/e10-trace` 查看。

### 常见报错诊断

| 报错原文 | 含义 | 处理 |
|---|---|---|
| `表单「X」落在 share 存储上；当前版本只支持物理表` | 新建应用刚建好时存储设置读取碰到最终一致性窗口，或应用未启用物理表 | 先 `--resume --concurrency 1`；连续多次仍报则核对应用存储设置，不要靠猜改 `layoutType` |
| `字段「X」未创建成功，无法配置选项` | 字段刚写入、选项配置读回抢跑 | `--resume --concurrency 1` |
| `字段「X」(dataKey) 写入后回读不到` | 平台写后读延迟 | `--resume --concurrency 1` |
| `数据库中已存在相同名称的表` | 软删除残留或并发同名冲突 | CLI 1.8.0+ 会自动回读重试 3 次；仍失败则 `--resume` |

## 闸门保护清单（模型不得改写）

`demo/requirements.json`、`demo/clarified-requirements.json`、`demo/approved-plan.json`、`.pi/e10-state.json`、`trace.jsonl`、`*.plan.json`、`*.plan.state.json`、`*.plan.snapshots/` 全部受保护；`*.spec.json` 仅在人类确认澄清后才可写。状态与审计请用 `/e10-gate`、`/e10-trace` 只读查看。

## 能力矩阵（基于 e10-cli 1.8.24，禁止扩大承诺）

| 层级 | 内容 | 处理方式 |
|---|---|---|
| spec 闭环（自动） | 应用、表单（FLOW/EXCEL）、23 类白名单字段与明细表、选项、台账/表单视图、表单权限（`role` + `allowEveryone`）、显示属性联动、函数联动、新建流程（节点/12 类操作者/节点字段权限/节点设置/出口与出口条件） | 本 Skill 全流程覆盖 |
| 单条命令补（需另行批准） | 菜单/发起菜单、页面/卡片/看板/仪表盘、应用发布、表单按钮/消息/基础设置/布局样式、SQL 联动与跨表带出、流程消息/编号/加签/子流程/投票/机器人、已有资源的修改或删除 | 列成清单，给出准确 `e10-cli` 命令名，不要写成「请手工点页面」 |
| 平台/租户能力（非 harness 可解决） | AI 智能 Review、应用市场安装、租户级 AI 服务与授权 | 明确说明前置条件，不猜测 |

- spec **只增不改不删**；未知键、未知字段类型、SQL/relateFrom 联动、菜单/页面段会由 `validate` 带 JSON 路径直接报错，不会静默丢配置。
- 报错原文回灌给自己修正，**禁止编造不存在的命令或字段**。
- 明确区分「CLI 没暴露」与「平台不支持」。
- 所有结论给出证据等级：来自 `validate`/`plan` 输出的标「已验证」，来自推断的标「待确认」。

## 参考知识

公司 1.8.24 的完整平台知识在 `C:\Users\Administrator\.workbuddy\skills\weaver-e10-builder\references\`（265 篇）。
按 `SKILL.md` 的决策树按需阅读对应文档，不要一次全读进上下文。
