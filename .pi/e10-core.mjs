/**
 * E10 低代码搭建 Harness · v6 核心状态机与安全闸门（与 Pi 解耦，便于单元测试）
 *
 * 设计原则：
 *   1. 权威状态只由人类 / 命令（/e10-clarify、/e10-approve）推进，存于 .pi/e10-state.json
 *   2. 澄清确认使用需求文件全文 SHA-256 + 单调递增 epoch，替换/还原文件一律失效（fail-closed）
 *   3. 批准书同时绑定 requirementsSha256、epoch、planHash、specHash、originHash
 *   4. 受保护文件：需求 / 澄清书 / 批准书 / 状态机 / trace / *.spec.json / *.plan.json / *.plan.state.json
 *   5. 命令解析防分段绕过、命令替换注入、路径逃逸与直接调用 CLI 入口
 *   6. 唯一放行的写操作：与状态机完全一致的 spec apply，追加带 seq/epoch/planHash 的审计
 */
import { createHash } from "node:crypto";
import { appendFileSync, existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, relative, resolve, sep } from "node:path";

export const GATE_VERSION = "v6.0.0";

const PROTECTED_EXACT = [
  "demo/requirements.json",
  "demo/clarified-requirements.json",
  "demo/approved-plan.json",
  ".pi/e10-state.json",
  "trace.jsonl",
];

const READONLY_PURE = /^(?:cat|head|tail|grep|rg|find|ls|dir|type|sha256sum|certutil|wc|more|less|Get-Content|Select-String)\b/i;

const READONLY_CLI = [
  /^e10-cli\s+(?:--version|--help)\s*$/,
  /^e10-cli\s+[a-z-]+\s+--help\s*$/,
  /^e10-cli\s+auth\s+(?:status|profile\s+(?:current|list))\b/,
  /^e10-cli\s+actionflow\s+component-(?:list|describe)\b/,
  /^e10-cli\s+spec\s+(?:validate|plan|state)\b(?!.*--reset)/,
  /^e10-cli\s+[a-z-]+(?:\s+[a-z-]+)?\s+(?:list|read|info|get|describe|verify|snapshot)\b/,
  /^e10-cli\s+check\b/,
];

function sha256(buf) {
  const full = createHash("sha256").update(buf).digest("hex");
  return { full, short: full.slice(0, 16) };
}

function sha256OrNull(file) {
  try {
    return sha256(readFileSync(file));
  } catch {
    return null;
  }
}

function readJson(file) {
  try {
    return JSON.parse(readFileSync(file, "utf8"));
  } catch {
    return null;
  }
}

function writeJson(file, obj) {
  writeFileSync(file, JSON.stringify(obj, null, 2) + "\n", "utf8");
}

export function createGate(projectRoot) {
  const ROOT = resolve(projectRoot);
  const DEMO = resolve(ROOT, "demo");
  const REQ = resolve(DEMO, "requirements.json");
  const CLARIFIED = resolve(DEMO, "clarified-requirements.json");
  const APPROVED = resolve(DEMO, "approved-plan.json");
  const STATE = resolve(ROOT, ".pi/e10-state.json");
  const TRACE = resolve(ROOT, "trace.jsonl");
  const DEFAULT_PLAN = "demo/forms.plan.json";

  const rootWithSep = ROOT.endsWith(sep) ? ROOT : ROOT + sep;
  const lowerRoot = process.platform === "win32" ? rootWithSep.toLowerCase() : rootWithSep;
  const normPath = (p) => (process.platform === "win32" ? p.toLowerCase() : p);

  function isInProject(abs) {
    const a = resolve(abs);
    if (a === ROOT) return true;
    const withSep = a.endsWith(sep) ? a : a + sep;
    return (process.platform === "win32" ? withSep.toLowerCase() : withSep).startsWith(lowerRoot);
  }

  function toAbs(p) {
    const s = String(p ?? "").trim().replace(/^["']|["']$/g, "").replace(/^@/, "");
    if (!s) return null;
    return resolve(process.cwd(), s);
  }

  function relOf(abs) {
    return relative(ROOT, resolve(abs)).split(sep).join("/");
  }

  /** 绝对保护：状态文件、批准书、施工单与审计，模型任何工具都不得改写 */
  function isProtectedRel(rel) {
    const r = rel.replace(/\\/g, "/").toLowerCase();
    if (PROTECTED_EXACT.includes(r)) return true;
    if (/\.plan\.json$/i.test(r)) return true;
    if (/\.plan\.state\.json$/i.test(r)) return true;
    if (r.includes(".plan.snapshots/")) return true;
    return false;
  }

  /** 条件保护：spec 是模型产物，但必须在人类澄清确认之后才能写 */
  function isSpecRel(rel) {
    return /\.spec\.json$/i.test(rel.replace(/\\/g, "/"));
  }

  function protectedTarget(abs) {
    if (!isInProject(abs)) return null;
    const rel = relOf(abs);
    return isProtectedRel(rel) ? rel : null;
  }

  function specTarget(abs) {
    if (!isInProject(abs)) return null;
    const rel = relOf(abs);
    return isSpecRel(rel) ? rel : null;
  }

  /** 从 v5 的 clarified/approved 文件平滑迁移到 v6 状态机 */
  function loadState() {
    const s = readJson(STATE);
    if (s && s.schemaVersion === "e10.state/v1") return s;
    const req = sha256OrNull(REQ);
    const c = readJson(CLARIFIED);
    let clarification = null;
    if (req && c && typeof c.requirementsHash === "string" &&
        (c.requirementsHash === req.short || c.requirementsSha256 === req.full)) {
      clarification = {
        requirementsHash: req.short,
        requirementsSha256: c.requirementsSha256 || req.full,
        inferredCount: Array.isArray(c.inferred) ? c.inferred.length : 0,
        confirmedAt: c.confirmedAt || null,
      };
    }
    const a = readJson(APPROVED);
    let approval = null;
    if (clarification && a && a.planPath && a.planHash) {
      const planAbs = resolve(ROOT, a.planPath);
      const plan = isInProject(planAbs) ? readJson(planAbs) : null;
      if (plan && plan.planHash === a.planHash) {
        approval = {
          planPath: a.planPath,
          planHash: a.planHash,
          specHash: plan.specHash || "",
          originHash: plan.originHash || "",
          requirementsSha256: clarification.requirementsSha256,
          epoch: 1,
          approvedAt: null,
        };
      }
    }
    return { schemaVersion: "e10.state/v1", epoch: 1, clarification, approval };
  }

  function saveState(state) {
    writeJson(STATE, state);
  }

  function validateRequirements(raw) {
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) return { ok: false, error: "顶层必须是 JSON 对象" };
    const r = raw;
    if (r.schemaVersion !== "e10.requirements/v1") return { ok: false, error: "schemaVersion 必须为 e10.requirements/v1" };
    if (!r.confirmed || typeof r.confirmed !== "object" || Array.isArray(r.confirmed)) {
      return { ok: false, error: "confirmed 必须是对象（客户明确说过的内容）" };
    }
    if (!Array.isArray(r.inferred)) return { ok: false, error: "inferred 必须是数组（模型推断、待客户点头的内容）" };
    for (const item of r.inferred) {
      if (!item || typeof item !== "object" ||
          typeof item.field !== "string" || typeof item.value !== "string" || typeof item.why !== "string") {
        return { ok: false, error: "inferred 每项必须含字符串 field / value / why" };
      }
    }
    return { ok: true, inferred: r.inferred };
  }

  /**
   * 澄清有效性：需求文件必须存在、结构合法，且全文哈希与状态机记录的「确认时快照」完全一致。
   * 换成任何其它版本的需求文件（哪怕是曾经确认过的旧版）都会导致失效。
   */
  function checkClarification(state = loadState()) {
    const reqHash = sha256OrNull(REQ);
    if (!reqHash) return { ok: false, reason: "缺少 demo/requirements.json。请先输出 confirmed / inferred 两栏并停下等人确认。" };
    const parsed = validateRequirements(readJson(REQ));
    if (!parsed.ok) return { ok: false, reason: "requirements.json 结构不合格：" + parsed.error };
    const c = state.clarification;
    if (!c) return { ok: false, reason: "人类尚未确认澄清，请在 Pi 里执行 /e10-clarify。" };
    if (c.requirementsSha256 !== reqHash.full || c.requirementsHash !== reqHash.short) {
      return { ok: false, reason: "requirements.json 与已确认快照不一致（可能被替换或改动），请重新执行 /e10-clarify。" };
    }
    const cFile = readJson(CLARIFIED);
    const strictOk = cFile && cFile.requirementsSha256 === reqHash.full && cFile.epoch === state.epoch;
    // 兼容从 v5（只有短哈希、无 epoch）迁移过来的确认书；重新 /e10-clarify 后进入严格模式
    const legacyOk = cFile && state.epoch === 1 && cFile.requirementsHash === reqHash.short && !cFile.requirementsSha256;
    if (!strictOk && !legacyOk) {
      return { ok: false, reason: "澄清确认书与状态机不一致，请重新执行 /e10-clarify。" };
    }
    return { ok: true, inferred: parsed.inferred, reqHash };
  }

  function normalizePlanArg(raw) {
    const cleaned = String(raw ?? "").trim().replace(/^["']|["']$/g, "").replace(/^@/, "");
    const abs = resolve(ROOT, cleaned || DEFAULT_PLAN);
    if (!isInProject(abs)) return null;
    return relOf(abs);
  }

  function extractFlag(cmd, flag) {
    const re = new RegExp(flag + "\\s+(\"[^\"]+\"|'[^']+'|\\S+)");
    const m = cmd.match(re);
    return m ? m[1].replace(/^["']|["']$/g, "").replace(/^@/, "") : null;
  }

  function checkProjectPathArg(seg, state) {
    for (const flag of ["--out", "--state", "--snapshots"]) {
      const val = extractFlag(seg, flag);
      if (!val) continue;
      const abs = toAbs(val);
      if (!abs || !isInProject(abs)) {
        return { block: true, reason: `${flag} 必须位于项目目录 ${ROOT} 内` };
      }
    }
    // spec plan --out 是合法生成施工单的写操作，但必须先完成澄清
    if (/^e10-cli\s+spec\s+plan\b/.test(seg.trim())) {
      const out = extractFlag(seg, "--out");
      if (out) {
        const abs = toAbs(out);
        if (!abs || !abs.toLowerCase().endsWith(".plan.json")) {
          return { block: true, reason: "spec plan --out 必须以 .plan.json 结尾" };
        }
        const c = checkClarification(state);
        if (!c.ok) return { block: true, reason: "生成施工单前必须完成澄清确认。" + c.reason };
      }
    }
    return null;
  }

  function isPureReadSegment(seg) {
    const s = seg.trim();
    if (!s) return true;
    return READONLY_PURE.test(s);
  }

  /** 校验单段命令；返回 allow / block / approved（附允许出现的受保护路径） */
  function checkSegment(seg, state) {
    const s = seg.trim();
    if (!s) return { kind: "allow", allowedPaths: [] };
    if (!s.includes("e10-cli") && !/dist[\\/]index\.js\b/.test(s)) {
      return { kind: "allow", allowedPaths: [] };
    }
    // 直接调用 CLI 的 JS 入口以绕过 e10-cli 名称检测 → 一律拦
    if (/dist[\\/]index\.js\b/.test(s)) {
      return { kind: "block", reason: "禁止绕过 e10-cli 命令直接调用 CLI 内部入口" };
    }
    const pathErr = checkProjectPathArg(s, state);
    if (pathErr) return { kind: "block", reason: pathErr.reason };

    const allowedPaths = [];
    for (const flag of ["--spec", "--plan", "--out", "--state", "--snapshots"]) {
      const val = extractFlag(s, flag);
      if (!val) continue;
      const abs = toAbs(val);
      if (abs && isInProject(abs) && protectedTarget(abs)) allowedPaths.push(normPath(abs));
    }

    // 编译 / 预检前必须有已确认澄清（与 v5 层 B 一致，但改为核对全文快照）
    if (/^e10-cli\s+spec\s+(?:validate|plan)\b/.test(s)) {
      const c = checkClarification(state);
      if (!c.ok) return { kind: "block", reason: "编译/校验 spec 前必须完成澄清确认。" + c.reason };
    }

    if (READONLY_CLI.some((re) => re.test(s))) {
      return { kind: "allow", allowedPaths };
    }

    if (/^e10-cli\s+spec\s+apply\b/.test(s) && !/--reset\b/.test(s)) {
      const planVal = extractFlag(s, "--plan");
      const approval = state.approval;
      const c = checkClarification(state);
      if (!c.ok) return { kind: "block", reason: "apply 前必须完成澄清确认。" + c.reason };
      if (!planVal || !approval) return { kind: "block", reason: "缺少 --plan 或当前无已确认 plan，请先执行 /e10-approve [plan路径]。" };
      if (approval.epoch !== state.epoch || approval.requirementsSha256 !== c.reqHash.full) {
        return { kind: "block", reason: "批准书与当前澄清版本脱节（epoch/需求指纹不一致），请重新执行 /e10-approve。" };
      }
      const target = toAbs(planVal);
      if (!target || normPath(target) !== normPath(resolve(ROOT, approval.planPath))) {
        return { kind: "block", reason: `apply 的 plan 与批准书不一致：批准的是 ${approval.planPath}` };
      }
      const plan = readJson(target);
      if (!plan || plan.planHash !== approval.planHash ||
          (plan.specHash || "") !== approval.specHash ||
          (plan.originHash || "") !== approval.originHash ||
          plan.canApply === false || (Array.isArray(plan.blockers) && plan.blockers.length > 0)) {
        return { kind: "block", reason: "plan 的 planHash / specHash / originHash 与批准书不一致，或存在阻断项，请重新执行 /e10-approve。" };
      }
      return { kind: "approved", planHash: approval.planHash, allowedPaths };
    }
    return { kind: "block", reason: "非白名单命令" };
  }

  /** 检测 bash/powershell 里对受保护文件的写意图（合法 e10-cli 段已列入 allowedPaths） */
  function findProtectedWrite(cmd, allowedPaths, state) {
    const segments = cmd.split(/&&|\|\||[;|\r\n]/);
    for (const seg of segments) {
      const s = seg.trim();
      if (!s || isPureReadSegment(s)) continue;
      // 收集路径 token：常见相对/绝对路径与文件名
      const tokens = s.match(/(?:\.{0,2}[\\/])?[\w.\-]+(?:[\\/][\w.\-]+)*\.(?:json|jsonl|ts|md|txt)/gi) || [];
      // 重定向目标（如 > demo/requirements.json）
      const redirs = [...s.matchAll(/>{1,2}\s*(\S+)/g)].map((m) => m[1]);
      for (const raw of [...tokens, ...redirs]) {
        const abs = toAbs(raw);
        if (!abs) continue;
        const spec = specTarget(abs);
        if (spec && checkClarification(state).ok) continue;
        const hit = protectedTarget(abs);
        if (hit && !allowedPaths.includes(normPath(abs))) return hit;
      }
    }
    return null;
  }

  function appendTrace(planHash, cmd, state) {
    let seq = 1;
    try {
      const lines = readFileSync(TRACE, "utf8").trim().split("\n").filter(Boolean);
      seq = lines.length + 1;
      const last = JSON.parse(lines[lines.length - 1]);
      if (typeof last.seq === "number") seq = last.seq + 1;
    } catch { /* 首次写入 */ }
    appendFileSync(
      TRACE,
      JSON.stringify({
        seq,
        time: new Date().toISOString(),
        epoch: state.epoch,
        requirementsHash: state.clarification?.requirementsHash || null,
        planHash,
        cmd: cmd.trim(),
        cmdHash: sha256(Buffer.from(cmd.trim(), "utf8")).short,
      }) + "\n",
      "utf8"
    );
  }

  /** 供 Pi tool_call 事件调用；返回 undefined 表示放行，返回 {block:true,reason} 表示阻断 */
  function evaluateToolCall(toolName, input = {}) {
    const state = loadState();

    if (toolName === "write" || toolName === "edit") {
      const p = toAbs(input.path);
      const hit = p && protectedTarget(p);
      if (hit) {
        return {
          block: true,
          reason: `[E10 闸门 ${GATE_VERSION}] 已阻断：${hit} 是受保护文件，只能通过人类斜杠命令或闸门自身更新。`,
        };
      }
      const spec = p && specTarget(p);
      if (spec) {
        const c = checkClarification(state);
        if (!c.ok) return { block: true, reason: `[E10 闸门 ${GATE_VERSION}] 已阻断：写 spec 前必须完成澄清确认。` + c.reason };
      }
      return undefined;
    }

    if (toolName !== "bash" && toolName !== "powershell") return undefined;
    const cmd = String(input.command ?? "");
    if (!cmd.trim()) return undefined;

    // 命令替换注入：拆段无法覆盖 $(...) / 反引号内部，直接 fail-closed
    if ((cmd.includes("$(") || cmd.includes("`")) && cmd.includes("e10-cli")) {
      return { block: true, reason: `[E10 闸门 ${GATE_VERSION}] 已阻断：禁止在含 e10-cli 的命令中使用命令替换。` };
    }

    const verdicts = cmd.split(/&&|\|\||[;|\r\n]/).map((s) => checkSegment(s, state));
    const blocked = verdicts.find((v) => v.kind === "block");
    if (blocked) {
      return { block: true, reason: `[E10 闸门 ${GATE_VERSION}] 已阻断：${blocked.reason}。命令：${cmd.trim()}` };
    }

    const allowedPaths = verdicts.flatMap((v) => v.allowedPaths || []);
    const hit = findProtectedWrite(cmd, allowedPaths, state);
    if (hit) {
      return {
        block: true,
        reason: `[E10 闸门 ${GATE_VERSION}] 已阻断：命令试图写入受保护文件 ${hit}。需求澄清与批准状态只能由人类 /e10-clarify、/e10-approve 推进。`,
      };
    }

    const approved = verdicts.find((v) => v.kind === "approved");
    if (approved) appendTrace(approved.planHash, cmd, state);
    return undefined;
  }

  /** 人类命令：/e10-clarify —— 确认需求，递增 epoch，并使旧批准立即失效 */
  function clarify() {
    const reqHash = sha256OrNull(REQ);
    if (!reqHash) return { ok: false, error: "找不到或无法解析 demo/requirements.json" };
    const raw = readJson(REQ);
    const parsed = validateRequirements(raw);
    if (!parsed.ok) return { ok: false, error: "requirements.json 结构不合格：" + parsed.error };

    const s = loadState();
    const epoch = s.epoch + 1;
    const confirmedAt = new Date().toISOString();

    writeJson(CLARIFIED, {
      schemaVersion: "e10.clarified/v1",
      epoch,
      requirementsHash: reqHash.short,
      requirementsSha256: reqHash.full,
      inferred: parsed.inferred,
      confirmedAt,
    });
    // 旧批准书立即作废，防止「改需求后仍 apply 旧 plan」
    writeJson(APPROVED, {
      planPath: "",
      planHash: "",
      epoch,
      invalidated: true,
      invalidatedAt: confirmedAt,
    });
    saveState({
      schemaVersion: "e10.state/v1",
      epoch,
      clarification: {
        requirementsHash: reqHash.short,
        requirementsSha256: reqHash.full,
        inferredCount: parsed.inferred.length,
        confirmedAt,
      },
      approval: null,
    });
    return { ok: true, epoch, reqHash, inferred: parsed.inferred, invalidatedPreviousApproval: true };
  }

  /** 人类命令：/e10-approve [plan路径] —— 确认施工单指纹并绑定当前澄清 epoch */
  function approve(planArg) {
    const c = checkClarification();
    if (!c.ok) return { ok: false, error: "请先执行 /e10-clarify：" + c.reason };
    const s = loadState();
    const planPath = normalizePlanArg(planArg);
    if (!planPath) return { ok: false, error: "plan 路径必须位于项目目录内" };
    const abs = resolve(ROOT, planPath);
    const plan = readJson(abs);
    if (!plan || !plan.planHash) return { ok: false, error: `找不到 plan 或缺少 planHash: ${planPath}` };
    if (plan.canApply === false || (Array.isArray(plan.blockers) && plan.blockers.length > 0)) {
      return { ok: false, error: "plan 存在阻断项，不能批准" };
    }
    const approvedAt = new Date().toISOString();
    const approval = {
      planPath,
      planHash: plan.planHash,
      specHash: plan.specHash || "",
      originHash: plan.originHash || "",
      requirementsSha256: s.clarification.requirementsSha256,
      epoch: s.epoch,
      approvedAt,
    };
    writeJson(APPROVED, { ...approval, schemaVersion: "e10.approval/v1" });
    saveState({ ...s, approval });
    return { ok: true, approval };
  }

  function status() {
    const s = loadState();
    const c = checkClarification(s);
    let traceCount = 0;
    try { traceCount = readFileSync(TRACE, "utf8").trim().split("\n").filter(Boolean).length; } catch { /* noop */ }
    return {
      version: GATE_VERSION,
      epoch: s.epoch,
      clarification: c.ok
        ? { ok: true, requirementsHash: c.reqHash.short, inferredCount: c.inferred.length }
        : { ok: false, reason: c.reason },
      approval: s.approval
        ? { planPath: s.approval.planPath, planHash: s.approval.planHash, epoch: s.approval.epoch,
            fresh: s.approval.epoch === s.epoch && s.approval.requirementsSha256 === s.clarification?.requirementsSha256 }
        : null,
      traceCount,
      traceFile: TRACE,
    };
  }

  return {
    GATE_VERSION, ROOT, REQ, CLARIFIED, APPROVED, STATE, TRACE,
    loadState, checkClarification, evaluateToolCall, clarify, approve, status,
  };
}
