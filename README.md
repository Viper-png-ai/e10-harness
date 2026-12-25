# E10 Harness

面向泛微 E10 低代码场景的 **Pi harness**：把客户的自然语言需求，经人类确认后，确定性地编译为 `app.spec.json`，并在代码级管控平台写入。

核心思想：**模型只负责「翻译」，人负责「拍板」，闸门负责「不让越权」**。

---

## 快速开始

前置：`pi` 1.11.0、`e10-cli` 1.8.24、已配置 E10 认证（`~/.e10-cli/profiles/eteams/auth`）、Pi 已 `/login` 选模型。

```bash
cd e10-harness
pi --no-extensions --extension ./.pi/extensions/e10-gate.ts
```

进入 Pi 后的标准流程：

```text
/skill:e10-build          # 模型产出 demo/requirements.json（confirmed / inferred），然后停下
/e10-clarify              # 人类确认推断项，递增 epoch，旧批准立刻作废
（模型编译 spec → validate → plan --strict，报告 planHash 后停下）
/e10-approve demo/xxx.plan.json   # 人类确认施工单指纹
（模型执行 e10-cli spec apply --plan @demo/xxx.plan.json --concurrency 1）
/e10-gate                 # 查看 epoch、澄清与批准指纹
/e10-trace                # 查看审计链
/e10-doctor               # 生产自检
/e10-init                 # 首次把兼容态固化为 .pi/e10-state.json
```

会话恢复（关闭窗口不丢历史）：

```bash
pi --continue --no-extensions --extension ./.pi/extensions/e10-gate.ts
pi --resume   --no-extensions --extension ./.pi/extensions/e10-gate.ts
```

---

## 生产运维

| 操作 | 命令 | 说明 |
|---|---|---|
| 回归测试 | `npm test` | 20 项纯 Node 测试，无需 Pi / 网络 / 租户 |
| 重签治理锚点 | `npm run seal` | **仅人类在终端执行**；发布新版本或手动改治理文件后必须重签 |
| CI 校验 | GitHub Actions | push/PR 自动跑回归 + 治理锚点一致性校验 |
| 生产自检 | Pi 内 `/e10-doctor` | 检查治理锚点、认证、状态机、审计链 seq 连续性 |

**治理自保护**：`.pi/e10-core.mjs`、`.pi/extensions/e10-gate.ts`、`.pi/skills/e10-build/SKILL.md`、`scripts/seal.mjs`、`package.json`、`tests/gate.test.mjs`、`.github/workflows/ci.yml` 与 `.pi/governance.json` 受保护；一旦锚点哈希漂移，闸门全局 fail-closed，防止「改闸门代码再重启」绕过。

---

## 五道防线

1. **澄清前置（fail-closed）**：写 `*.spec.json`、`spec validate`、`spec plan` 前必须有 `demo/requirements.json` 且 `/e10-clarify` 已确认全文 SHA-256 + epoch。
2. **两道人工确认**：`/e10-clarify`（确认需求推断）与 `/e10-approve [plan路径]`（确认 planHash/specHash/originHash）；模型无法通过 `tool_call` 触发斜杠命令。
3. **受保护文件分层**：需求/澄清/批准/状态机/trace/治理代码/plan/state/snapshots 绝对保护；`*.spec.json` 仅在澄清后可写。拦 bash 重定向、`cp`/`mv`/`rm -rf` 目录覆盖、`node -e`、`git checkout`、命令替换 `$(...)`。
4. **唯一写通道**：只放行与批准书五项指纹一致、无 `--reset` 的 `spec apply`，每次追加 `seq/epoch/requirementsHash/planHash/cmdHash` 到 `trace.jsonl`。
5. **治理锚点**：核心代码与 Skill 哈希封存，漂移即全局阻断。

---

## 能力边界（基于 e10-cli 1.8.24）

| 类别 | 内容 | 状态 |
|---|---|---|
| spec 主干 | 应用、表单（FLOW/EXCEL）、23 类白名单字段、明细表、选项、台账/表单视图、表单权限、显示/函数联动 | ✅ 闭环 |
| 流程 spec | 新建流程、节点、操作者（12 类）、节点字段权限、节点设置、出口与出口条件 | ✅ 已纳入 Skill 闭环并实测 apply（`demo/clothing-workflow.spec.json`，平台流程 ID `1352883890612797477`） |
| 单条命令补 | 菜单、页面/卡片/看板、应用发布、按钮/消息/基础设置、SQL 联动、已有资源修改 | ⚠️ 需单独批准执行，不在 spec apply 内 |
| 平台/租户能力 | AI 智能 Review 等依赖租户 AI 服务与授权 | ❌ 非 harness 可解决 |

`spec` **只增不改不删**；不静默丢未知配置，`validate` 会带 JSON 路径直接报错并提示应改用的单条命令。

---

## 版本

- `v5.0.0` 澄清前置 + 指纹闸门
- `v6.0.0` 状态机闸门与防绕过（关闭 #1）
- `v6.1.0` apply 并发/续跑策略与诊断（关闭 #2）
- `v7.0.0` 生产安全基线：治理自保护、目录级防护、`/e10-init`、`/e10-doctor`、CI/README/CHANGELOG
- `v7.1.0` 流程闭环与能力矩阵（生产 GA）· 治理锚点行尾无关化
