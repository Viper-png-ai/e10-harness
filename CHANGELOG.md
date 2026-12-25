# Changelog

## v7.1.0 · 流程闭环与能力矩阵（生产 GA）

- 把 CLI 1.8.24 已支持的完整 workflow spec 纳入 `e10-build` Skill：两段式（表单 spec → 流程 spec）、`app.id` 精准命中、`forms: []` + `obj:<objId>`、4 类节点、12 类操作者、字段权限、出口条件与完备性、`layout` 限制。
- 新增完整能力矩阵（spec 闭环 / 单条命令补 / 平台与租户能力），禁止扩大承诺。
- 治理锚点行尾无关化：Windows CRLF 与 Linux LF 计算同一哈希，避免跨平台 checkout 触发 fail-closed。
- 真实闭环验证：尚衣坊「补货审批」流程 spec → validate 通过 → `plan --strict` 新建 5 / 阻断 0 → 闸门放行 apply `applied 5 / noop 1 / failed 0` → 平台回读流程 ID `1352883890612797477`。
- 回归测试 20 → 22 项，22/22 通过。

## v7.0.0 · 生产安全基线

- 治理自保护：新增 `GOVERNANCE_FILES` 与 `.pi/governance.json` 哈希锚点，核心代码/Skill/CI/seal 漂移即全局 fail-closed（`npm run seal` 仅人类执行）。
- 目录级写防护：拦 `mv demo ...`、`rm -rf demo`、`cp -r demo/_backup/. demo/`、`mv .pi ...` 等绕过单文件检查的目录覆盖。
- 泛化工具路径保护：任何带 `path`/`filePath` 的写类工具同样受保护；只读语义工具放行。
- 新增 `/e10-init`（固化生产状态机）与 `/e10-doctor`（治理锚点、认证、状态机、审计链自检）。
- 工程化：`package.json`（`npm test` / `npm run seal`）、GitHub Actions CI、README.md、CHANGELOG.md。
- `GATE_VERSION` 对齐 v7.0.0；回归测试 15 → 20 项，20/20 通过。

## v6.1.0 · apply 运行策略与故障诊断（关闭 #2）

- SKILL.md 固化新建应用 `--concurrency 1` 与 `--resume --concurrency 1` 续跑策略、4 类报错诊断表。
- 回归测试新增续跑放行与文档防漂移检查（15/15）。

## v6.0.0 · 状态机闸门与防绕过重构（关闭 #1）

- `.pi/e10-state.json` 权威 epoch 状态机 + 不可变需求全文 SHA-256 快照；`/e10-clarify` 立即作废旧批准。
- 批准书五项绑定（requirementsSha256/epoch/planHash/specHash/originHash）；拦路径逃逸、命令替换、直调 CLI 内部入口。
- 核心抽离为 `.pi/e10-core.mjs`；新增 `/e10-trace`；兼容 v5 状态迁移。

## v5.0.0 · 澄清前置 + 指纹闸门

- `demo/requirements.json`（confirmed / inferred）+ `/e10-clarify` + `/e10-approve` 两道人工确认。
- `e10-build` Skill 5 步工作流与 23 类字段白名单；`trace.jsonl` 审计。
