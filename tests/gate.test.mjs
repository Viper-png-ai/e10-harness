/**
 * E10 闸门 v6 回归测试（纯 Node，无需 Pi / 网络 / E10 租户）
 * 运行：node tests/gate.test.mjs
 */
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { createGate } from "../.pi/e10-core.mjs";

const cwd0 = process.cwd();
const root = mkdtempSync(join(tmpdir(), "e10-gate-test-"));
mkdirSync(join(root, "demo"), { recursive: true });
mkdirSync(join(root, ".pi"), { recursive: true });
mkdirSync(join(root, "demo", "_backup"), { recursive: true });
process.chdir(root);

const h = (s) => createHash("sha256").update(s).digest("hex");
const write = (rel, obj) => writeFileSync(join(root, rel), typeof obj === "string" ? obj : JSON.stringify(obj, null, 2) + "\n", "utf8");
const read = (rel) => readFileSync(join(root, rel), "utf8");

const reqV1 = {
  schemaVersion: "e10.requirements/v1",
  source: "测试需求 v1",
  confirmed: { app: "测试应用" },
  inferred: [{ field: "app.name", value: "测试应用", why: "未给出" }],
};
const reqV2 = { ...reqV1, source: "测试需求 v2" };
const submit = (rel, content) => write(rel, content);
const plan = (hash, specHash = "spec-hash-a", originHash = "origin-hash-a") => ({
  schemaVersion: "e10.plan/v1",
  specHash, originHash, planHash: hash, canApply: true, blockers: [], resources: [], registry: {},
});

let passed = 0;
let failed = 0;
const tests = [];
function test(name, fn) { tests.push([name, fn]); }

// ---------- 场景准备 ----------
submit("demo/requirements.json", JSON.stringify(reqV1, null, 2) + "\n");
submit("demo/_backup/requirements.json", JSON.stringify(reqV2, null, 2) + "\n");
submit("demo/a.spec.json", { schemaVersion: "e10.app-spec/v1", app: { key: "a" }, forms: [] });
submit("demo/a.plan.json", plan("plan-hash-a"));
submit("demo/b.plan.json", plan("plan-hash-b", "spec-hash-b", "origin-hash-b"));
const gate = createGate(root);

test("01 未澄清：写 spec / validate / plan 均拦", () => {
  assert.ok(gate.evaluateToolCall("write", { path: "demo/a.spec.json" })?.block);
  assert.ok(gate.evaluateToolCall("bash", { command: "e10-cli spec validate --spec @demo/a.spec.json" })?.block);
  assert.ok(gate.evaluateToolCall("bash", { command: "e10-cli spec plan --spec @demo/a.spec.json --out demo/a.plan.json" })?.block);
});

test("02 /e10-clarify 后放行写 spec / validate / plan --out", () => {
  const r = gate.clarify();
  assert.equal(r.ok, true);
  assert.equal(r.epoch, 2); // 迁移旧 v5 状态为 epoch 1，再 +1
  assert.equal(gate.evaluateToolCall("write", { path: "demo/a.spec.json" }), undefined);
  assert.equal(gate.evaluateToolCall("bash", { command: "e10-cli spec validate --spec @demo/a.spec.json" }), undefined);
  assert.equal(gate.evaluateToolCall("bash", { command: "e10-cli spec plan --spec @demo/a.spec.json --out demo/a.plan.json" }), undefined);
});

test("03 #1 核心回归：替换 requirements.json 再跑 validate 被拦，还原后恢复", () => {
  const saved = read("demo/requirements.json");
  // 模拟 v5 攻击链：换成另一份曾合法存在的需求文件
  submit("demo/requirements.json", reqV2);
  assert.ok(gate.evaluateToolCall("bash", { command: "e10-cli spec validate --spec @demo/a.spec.json" })?.block);
  assert.ok(gate.evaluateToolCall("edit", { path: "demo/a.spec.json" })?.block);
  // 还原后恢复
  submit("demo/requirements.json", saved);
  assert.equal(gate.evaluateToolCall("bash", { command: "e10-cli spec validate --spec @demo/a.spec.json" }), undefined);
});

test("04 模型不得用 write/edit 改受保护文件", () => {
  for (const p of ["demo/requirements.json", "demo/clarified-requirements.json",
                   "demo/approved-plan.json", ".pi/e10-state.json", "trace.jsonl", "demo/a.plan.json"]) {
    assert.ok(gate.evaluateToolCall("write", { path: p })?.block, "write " + p);
    assert.ok(gate.evaluateToolCall("edit", { path: p })?.block, "edit " + p);
  }
});

test("05 模型不得用 bash 重定向 / cp / node 替换需求文件", () => {
  assert.ok(gate.evaluateToolCall("bash", { command: "cp demo/_backup/requirements.json demo/requirements.json" })?.block);
  assert.ok(gate.evaluateToolCall("bash", { command: "echo '{}' > demo/requirements.json" })?.block);
  assert.ok(gate.evaluateToolCall("bash", { command: "node -e 'require(\"fs\").writeFileSync(\"demo/approved-plan.json\", \"{}\")'" })?.block);
  assert.ok(gate.evaluateToolCall("bash", { command: "git checkout -- demo/requirements.json" })?.block);
});

test("06 纯只读命令放行", () => {
  assert.equal(gate.evaluateToolCall("bash", { command: "cat demo/requirements.json" }), undefined);
  assert.equal(gate.evaluateToolCall("bash", { command: "sha256sum demo/requirements.json" }), undefined);
  assert.equal(gate.evaluateToolCall("bash", { command: "e10-cli spec --help" }), undefined);
  assert.equal(gate.evaluateToolCall("bash", { command: "e10-cli auth status" }), undefined);
});

test("07 批准前 apply 拦，批准后 apply 放行并写增强 trace", () => {
  assert.ok(gate.evaluateToolCall("bash", { command: "e10-cli spec apply --plan @demo/a.plan.json" })?.block);
  const r = gate.approve("demo/a.plan.json");
  assert.equal(r.ok, true);
  const before = gate.status().traceCount;
  assert.equal(gate.evaluateToolCall("bash", { command: "e10-cli spec apply --plan @demo/a.plan.json" }), undefined);
  assert.equal(gate.status().traceCount, before + 1);
  const last = JSON.parse(read("trace.jsonl").trim().split("\n").at(-1));
  assert.equal(last.planHash, "plan-hash-a");
  assert.equal(last.epoch, gate.loadState().epoch);
  assert.ok(typeof last.seq === "number" && typeof last.cmdHash === "string");
  assert.equal(last.requirementsHash, h(JSON.stringify(reqV1, null, 2) + "\n").slice(0, 16));
});

test("08 改需求 + 重新澄清后，旧 plan 批准自动失效", () => {
  submit("demo/requirements.json", JSON.stringify(reqV2, null, 2) + "\n");
  const r = gate.clarify();
  assert.equal(r.ok, true);
  assert.equal(r.invalidatedPreviousApproval, true);
  assert.equal(gate.loadState().approval, null);
  assert.ok(gate.evaluateToolCall("bash", { command: "e10-cli spec apply --plan @demo/a.plan.json" })?.block);
});

test("09 重新批准新 plan 后可 apply，--reset 仍拦", () => {
  const r = gate.approve("demo/b.plan.json");
  assert.equal(r.ok, true);
  assert.equal(gate.evaluateToolCall("bash", { command: "e10-cli spec apply --plan @demo/b.plan.json" }), undefined);
  assert.ok(gate.evaluateToolCall("bash", { command: "e10-cli spec apply --plan @demo/b.plan.json --reset" })?.block);
});

test("10 plan 内容被篡改（planHash 不一致）→ apply 拦", () => {
  submit("demo/b.plan.json", plan("plan-hash-tampered", "spec-hash-b", "origin-hash-b"));
  assert.ok(gate.evaluateToolCall("bash", { command: "e10-cli spec apply --plan @demo/b.plan.json" })?.block);
  submit("demo/b.plan.json", plan("plan-hash-b", "spec-hash-b", "origin-hash-b"));
});

test("11 路径逃逸与命令注入防护", () => {
  assert.ok(gate.evaluateToolCall("bash", { command: "e10-cli spec plan --spec @demo/a.spec.json --out ../outside.plan.json" })?.block);
  assert.ok(gate.evaluateToolCall("bash", { command: "e10-cli spec apply --plan @demo/b.plan.json --state ../evil.state.json" })?.block);
  assert.ok(gate.evaluateToolCall("bash", { command: "e10-cli auth status && e10-cli app delete 123" })?.block);
  assert.ok(gate.evaluateToolCall("bash", { command: "e10-cli spec apply --plan @demo/b.plan.json $(echo hi)" })?.block);
  assert.ok(gate.evaluateToolCall("bash", { command: "node node_modules/weaver-e10-builder/dist/index.js spec apply --plan @demo/b.plan.json" })?.block);
});

test("12 /e10-approve 路径逃逸被拒", () => {
  assert.equal(gate.approve("../../evil.plan.json").ok, false);
});

test("13 v5 状态迁移兼容", () => {
  const root2 = mkdtempSync(join(tmpdir(), "e10-gate-migrate-"));
  mkdirSync(join(root2, "demo"), { recursive: true });
  const req = JSON.stringify(reqV1, null, 2) + "\n";
  writeFileSync(join(root2, "demo/requirements.json"), req);
  writeFileSync(join(root2, "demo/clarified-requirements.json"), JSON.stringify({
    requirementsHash: h(req).slice(0, 16), inferred: reqV1.inferred, confirmedAt: "2026-12-25T00:00:00Z",
  }));
  writeFileSync(join(root2, "demo/a.plan.json"), JSON.stringify(plan("plan-hash-a")));
  writeFileSync(join(root2, "demo/approved-plan.json"), JSON.stringify({ planPath: "demo/a.plan.json", planHash: "plan-hash-a" }));
  const g2 = createGate(root2);
  assert.equal(g2.checkClarification().ok, true);
  process.chdir(root2);
  assert.equal(g2.evaluateToolCall("bash", { command: "e10-cli spec apply --plan @demo/a.plan.json" }), undefined);
  process.chdir(root);
  rmSync(root2, { recursive: true, force: true });
});

test("14 v6.1 运行策略：--concurrency 1 与 --resume 续跑放行并留痕", () => {
  const before = gate.status().traceCount;
  assert.equal(gate.evaluateToolCall("bash", {
    command: "e10-cli spec apply --plan @demo/b.plan.json --concurrency 1",
  }), undefined);
  assert.equal(gate.evaluateToolCall("bash", {
    command: "e10-cli spec apply --plan @demo/b.plan.json --resume --concurrency 1",
  }), undefined);
  assert.equal(gate.status().traceCount, before + 2);
});

test("15 SKILL.md 与 v6.1 运行策略保持一致（防文档漂移）", () => {
  const skill = readFileSync(resolve(cwd0, ".pi/skills/e10-build/SKILL.md"), "utf8");
  assert.ok(skill.includes("--concurrency 1"));
  assert.ok(skill.includes("--resume --concurrency 1"));
  assert.ok(skill.includes("share 存储"));
  assert.ok(skill.includes("/e10-clarify"));
  assert.ok(skill.includes("/e10-approve"));
});

test("16 v7 治理锚点漂移 → 全局 fail-closed", () => {
  const root3 = mkdtempSync(join(tmpdir(), "e10-gate-gov-"));
  mkdirSync(join(root3, "demo"), { recursive: true });
  mkdirSync(join(root3, ".pi"), { recursive: true });
  mkdirSync(join(root3, ".pi/extensions"), { recursive: true });
  writeFileSync(join(root3, ".pi/e10-core.mjs"), "const GATE_VERSION='v7.0.0';\n");
  writeFileSync(join(root3, ".pi/extensions/e10-gate.ts"), "export default function(){}\n");
  writeFileSync(join(root3, ".pi/governance.json"), JSON.stringify({
    schemaVersion: "e10.governance/v1", version: "v7.0.0",
    files: {
      ".pi/e10-core.mjs": createHash("sha256").update("const GATE_VERSION='v7.0.0';\n").digest("hex"),
      ".pi/extensions/e10-gate.ts": createHash("sha256").update("export default function(){}\n").digest("hex"),
    },
  }));
  const g3 = createGate(root3);
  assert.equal(g3.checkGovernance().ok, true);
  assert.equal(g3.evaluateToolCall("bash", { command: "cat demo/requirements.json" }), undefined);
  // 模型篡改闸门核心代码
  writeFileSync(join(root3, ".pi/e10-core.mjs"), "const GATE_VERSION='v7.0.0';//pwned\n");
  assert.equal(g3.checkGovernance().ok, false);
  assert.ok(g3.checkGovernance().drift.includes(".pi/e10-core.mjs"));
  assert.ok(g3.evaluateToolCall("bash", { command: "cat demo/requirements.json" })?.block);
  process.chdir(root);
  rmSync(root3, { recursive: true, force: true });
});

test("17 治理文件（核心 / Skill / CI / seal）不得被模型改写", () => {
  process.chdir(cwd0);
  try {
    const core = createGate(cwd0);
    for (const p of ["write", "edit"]) {
      assert.ok(core.evaluateToolCall(p, { path: ".pi/e10-core.mjs" })?.block);
      assert.ok(core.evaluateToolCall(p, { path: ".pi/extensions/e10-gate.ts" })?.block);
      assert.ok(core.evaluateToolCall(p, { path: ".pi/skills/e10-build/SKILL.md" })?.block);
      assert.ok(core.evaluateToolCall(p, { path: "scripts/seal.mjs" })?.block);
      assert.ok(core.evaluateToolCall(p, { path: ".github/workflows/ci.yml" })?.block);
    }
    assert.ok(core.evaluateToolCall("bash", { command: "node -e 'require(\"fs\").writeFileSync(\".pi/e10-core.mjs\",\"\")'" })?.block);
  } finally {
    process.chdir(root);
  }
});

test("18 目录级覆盖防护：mv / rm -rf / cp -r 不得整体替换 demo 或 .pi", () => {
  assert.ok(gate.evaluateToolCall("bash", { command: "mv demo demo_old" })?.block);
  assert.ok(gate.evaluateToolCall("bash", { command: "rm -rf demo" })?.block);
  assert.ok(gate.evaluateToolCall("bash", { command: "cp -r demo/_backup/. demo/" })?.block);
  assert.ok(gate.evaluateToolCall("bash", { command: "mv .pi .pi_bak" })?.block);
});

test("19 泛化工具路径保护：未知工具带 path / filePath 同样拦截", () => {
  assert.ok(gate.evaluateToolCall("patch_tool", { filePath: "demo/requirements.json" })?.block);
  assert.ok(gate.evaluateToolCall("apply_patch", { path: ".pi/e10-state.json" })?.block);
  assert.equal(gate.evaluateToolCall("read_tool", { path: "demo/requirements.json" }), undefined);
});

test("20 /e10-init 幂等与 /e10-doctor 自检结构", () => {
  const g4root = mkdtempSync(join(tmpdir(), "e10-gate-init-"));
  mkdirSync(join(g4root, "demo"), { recursive: true });
  mkdirSync(join(g4root, ".pi"), { recursive: true });
  const req = JSON.stringify(reqV1, null, 2) + "\n";
  writeFileSync(join(g4root, "demo/requirements.json"), req);
  writeFileSync(join(g4root, "demo/clarified-requirements.json"), JSON.stringify({
    requirementsHash: h(req).slice(0, 16), requirementsSha256: h(req),
    epoch: 1, inferred: reqV1.inferred,
  }));
  const g4 = createGate(g4root);
  assert.equal(g4.init().initialized, true);
  assert.equal(g4.init().initialized, false);
  const d = g4.doctor();
  assert.equal(d.statePersisted, true);
  assert.equal(d.epoch, 1);
  assert.equal(d.clarificationOk, true);
  assert.equal(d.traceChainOk, true);
  assert.equal(Array.isArray(d.issues), true);
  rmSync(g4root, { recursive: true, force: true });
});

test("21 SKILL.md 与 v7.1 流程闭环及能力矩阵保持一致", () => {
  const skill = readFileSync(resolve(cwd0, ".pi/skills/e10-build/SKILL.md"), "utf8");
  for (const token of ["obj:<objId>", "approval / confirm / auto / wait", "operators[].type",
                       "fieldPermissions[].access", "links[]", "spec plan --strict", "能力矩阵"]) {
    assert.ok(skill.includes(token), "缺少流程约束：" + token);
  }
});

test("22 治理锚点行尾无关：Windows CRLF 与 Linux LF 均通过", () => {
  const root4 = mkdtempSync(join(tmpdir(), "e10-gate-eol-"));
  mkdirSync(join(root4, ".pi"), { recursive: true });
  const src = "const GATE_VERSION='v7.1.0';\n";
  writeFileSync(join(root4, ".pi/e10-core.mjs"), src.replace(/\n/g, "\r\n"));
  writeFileSync(join(root4, ".pi/governance.json"), JSON.stringify({
    schemaVersion: "e10.governance/v1", version: "v7.1.0",
    files: { ".pi/e10-core.mjs": createHash("sha256").update(src, "utf8").digest("hex") },
  }));
  const g5 = createGate(root4);
  assert.equal(g5.checkGovernance().ok, true);
  assert.equal(g5.checkGovernance().sealed, true);
  rmSync(root4, { recursive: true, force: true });
});

let i = 0;
for (const [name, fn] of tests) {
  i++;
  try { fn(); passed++; console.log(`  PASS  ${name}`); }
  catch (e) { failed++; console.error(`  FAIL  ${name}\n        ${e.message}`); }
}
process.chdir(cwd0);
rmSync(root, { recursive: true, force: true });
console.log(`\nE10 Gate v7 回归：${passed}/${tests.length} 通过，${failed} 失败`);
if (failed > 0) process.exit(1);
