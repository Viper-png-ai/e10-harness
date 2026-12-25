---
name: e10-build
description: 把泛微 E10 客户的自然语言需求编译成 app.spec.json，并通过 validate/plan 闭环校验。当用户要求搭建 E10 应用、表单、字段、视图、流程或权限时使用。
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
| 流程 | 是否要审批流；节点、审批人、出口条件；不清楚就单独列为后续单条命令补 |

## spec 硬约束

- `schemaVersion` 固定 `"e10.app-spec/v1"`。
- `key` 是你在 JSON 内部起的稳定代号（供 `displayFields` 等互相引用）；
  `fieldName` 是界面标题；`dataKey` 是落库列名。**三者不得混用**。
- `componentKey` 只能取这 23 种：`Text / TextArea / Number / Money / Date / DateTime / DateRange / Select / SelectMultiple / RadioBox / CheckBox / Employee / Department / SubCompany / Switch / Mobile / Email / FileComponent / DetailTable / Browser / EBuilder / IDCard / Progress`。
  超出白名单的类型（如 `City`）**不要塞进 spec**，标注「需 apply 后用 `form add-field` 等单条命令补」。
- 若业务要求全员可见，在表单上写 `"allowEveryone": true`，否则 plan 会告警「普通员工看不到数据」。
- 一份表单 spec 不超过 50 张表单；流程与表单分两份 spec，先表单后流程。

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

## 结果与边界

- 报错原文回灌给自己修正，**禁止编造不存在的命令或字段**。
- 明确区分「CLI 没暴露」与「平台不支持」：需要单条命令补的，列成清单，不要写成「请手工点页面」。
- 所有结论给出证据等级：来自 `validate`/`plan` 输出的标「已验证」，来自推断的标「待确认」。

## 参考知识

公司 1.8.24 的完整平台知识在 `C:\Users\Administrator\.workbuddy\skills\weaver-e10-builder\references\`（265 篇）。
按 `SKILL.md` 的决策树按需阅读对应文档，不要一次全读进上下文。
