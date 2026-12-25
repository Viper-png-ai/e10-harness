/**
 * E10 低代码搭建 Harness · 第 5 版：澄清前置 + 指纹闸门
 *
 * 规则（fail-closed，白名单外一律拦）：
 *   0. 澄清前置：模型写 *.spec.json 或跑 spec validate/plan 前，必须存在
 *      demo/requirements.json（confirmed / inferred 两栏）且已被人类 /e10-clarify 确认
 *   1. 只读盘点 / 离线校验 / 只读预检 / 帮助 + 不含 e10-cli 的辅助命令 → 放行
 *   2. 唯一允许的写操作：e10-cli spec apply --plan @<确认书指定且指纹一致的 plan>
 *      → 放行，并追加一行带 planHash 的 JSON 到 trace.jsonl
 *   3. 其余所有 e10-cli 写命令，或 plan 与确认书不符 → 阻断
 *
 * 人确认：/e10-clarify（确认澄清）→ /e10-approve [plan路径]（确认 plan 指纹）
 * 运行：cd e10-harness && pi --no-extensions --extension ./.pi/extensions/e10-gate.ts
 */
import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";
import { createHash } from "node:crypto";
import { existsSync, appendFileSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

// 用扩展文件自己的位置反推项目根，避免从别的目录启动 pi 时路径漂移
const PROJECT_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const DEMO_DIR = resolve(PROJECT_ROOT, "demo");
const REQUIREMENTS_FILE = resolve(DEMO_DIR, "requirements.json");
const CLARIFIED_FILE = resolve(DEMO_DIR, "clarified-requirements.json");
const APPROVED_FILE = resolve(DEMO_DIR, "approved-plan.json");
const TRACE_FILE = resolve(PROJECT_ROOT, "trace.jsonl");
const DEFAULT_PLAN = "demo/forms.plan.json";

const READONLY_PATTERNS: RegExp[] = [
  /e10-cli\s+(--version|--help)\b/,
  /^(?:which|where|type)\s+e10-cli\b/,
  /e10-cli\s+\S+\s+--help\b/, // 例如 e10-cli spec --help，纯帮助无副作用
  /e10-cli\s+auth\s+(status|profile\s+(current|list))\b/,
  /e10-cli\s+actionflow\s+component-(list|describe)\b/,
  /e10-cli\s+spec\s+(validate|plan|state)\b(?!.*--reset)/,
  /e10-cli\s+\S+(?:\s+\S+)?\s+(list|read|info|get|describe|verify|snapshot)\b/,
  /e10-cli\s+check\b/,
];

type InferredItem = { field: string; value: string; why: string };

function samePath(a: string, b: string): boolean {
  const norm = (p: string) => (process.platform === "win32" ? p.toLowerCase() : p);
  return norm(a) === norm(b);
}

function hashFile(p: string): string | null {
  try {
    return createHash("sha256").update(readFileSync(p)).digest("hex").slice(0, 16);
  } catch {
    return null;
  }
}

/** 校验 requirements.json 必须是「confirmed / inferred」两栏的结构化澄清 */
function validateRequirements(raw: unknown): { ok: true; inferred: InferredItem[] } | { ok: false; error: string } {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return { ok: false, error: "顶层必须是 JSON 对象" };
  const r = raw as Record<string, unknown>;
  if (r.schemaVersion !== "e10.requirements/v1") return { ok: false, error: "schemaVersion 必须为 e10.requirements/v1" };
  if (!r.confirmed || typeof r.confirmed !== "object" || Array.isArray(r.confirmed)) {
    return { ok: false, error: "confirmed 必须是对象（客户明确说过的内容）" };
  }
  if (!Array.isArray(r.inferred)) return { ok: false, error: "inferred 必须是数组（模型推断、待客户点头的内容）" };
  for (const item of r.inferred) {
    if (
      !item || typeof item !== "object" ||
      typeof (item as Record<string, unknown>).field !== "string" ||
      typeof (item as Record<string, unknown>).value !== "string" ||
      typeof (item as Record<string, unknown>).why !== "string"
    ) {
      return { ok: false, error: "inferred 每项必须含字符串 field / value / why" };
    }
  }
  return { ok: true, inferred: r.inferred as InferredItem[] };
}

/** 澄清是否已被人类确认且未过期（指纹一致） */
function checkClarification(): { ok: true } | { ok: false; reason: string } {
  const reqHash = hashFile(REQUIREMENTS_FILE);
  if (!reqHash) {
    return {
      ok: false,
      reason: "缺少 demo/requirements.json。请先按澄清清单输出 confirmed / inferred 两栏，停下来让人核对。",
    };
  }
  try {
    const c = JSON.parse(readFileSync(CLARIFIED_FILE, "utf8"));
    if (c.requirementsHash === reqHash) return { ok: true };
    return { ok: false, reason: "requirements.json 已被改动，请重新执行 /e10-clarify 确认。" };
  } catch {
    return { ok: false, reason: "人类尚未确认澄清，请在 Pi 里执行 /e10-clarify。" };
  }
}

/** 把用户给的 plan 路径限制在项目根内，并转成相对路径存入确认书 */
function normalizePlanArg(raw: string): string | null {
  const cleaned = raw.trim().replace(/^["']|["']$/g, "").replace(/^@/, "");
  const abs = resolve(PROJECT_ROOT, cleaned || DEFAULT_PLAN);
  const rootWithSep = PROJECT_ROOT.endsWith(sep) ? PROJECT_ROOT : PROJECT_ROOT + sep;
  const lowerAbs = process.platform === "win32" ? abs.toLowerCase() : abs;
  const lowerRoot = process.platform === "win32" ? rootWithSep.toLowerCase() : rootWithSep;
  if (!lowerAbs.startsWith(lowerRoot)) return null;
  return relative(PROJECT_ROOT, abs).split(sep).join("/");
}

/** 从命令里抠出 --plan 后面的文件路径，兼容 @前缀 和引号包裹 */
function extractPlanPath(segment: string): string | null {
  const m = segment.match(/--plan\s+("[^"]+"|'[^']+'|\S+)/);
  if (!m) return null;
  return m[1].replace(/^["']|["']$/g, "").replace(/^@/, "");
}

/** 读 plan 里的 planHash；任何异常都返回 null（fail-closed） */
function readPlanHash(planPath: string): string | null {
  try {
    const hash = JSON.parse(readFileSync(planPath, "utf8")).planHash;
    return typeof hash === "string" && hash.length > 0 ? hash : null;
  } catch {
    return null;
  }
}

function readApproval(): { planPath: string; planHash: string } | null {
  try {
    const a = JSON.parse(readFileSync(APPROVED_FILE, "utf8"));
    return typeof a.planPath === "string" && typeof a.planHash === "string" ? a : null;
  } catch {
    return null;
  }
}

type Verdict = "allow" | { approved: true; planHash: string } | "block";

function checkSegment(segment: string): Verdict {
  const s = segment.trim();
  if (!s) return "allow";
  // 本闸门只管 e10-cli；不含 e10-cli 的辅助命令（ls / which / head）交给 Pi 自身权限体系
  if (!s.includes("e10-cli")) return "allow";
  if (READONLY_PATTERNS.some((re) => re.test(s))) return "allow";

  // 唯一放行的写操作：与确认书记录的 plan 路径 + 指纹都一致，且无 --reset
  if (/e10-cli\s+spec\s+apply\b/.test(s) && !/--reset\b/.test(s)) {
    const planPath = extractPlanPath(s);
    const approval = readApproval();
    if (planPath && approval) {
      const target = resolve(PROJECT_ROOT, planPath);
      if (samePath(target, resolve(PROJECT_ROOT, approval.planPath))) {
        const actualHash = readPlanHash(target);
        if (actualHash && actualHash === approval.planHash) {
          return { approved: true, planHash: actualHash };
        }
      }
    }
  }
  return "block";
}

function blockReason(reason: string): { block: true; reason: string } {
  return { block: true, reason: "[E10 闸门] 已阻断: " + reason };
}

export default function (pi: ExtensionAPI) {
  pi.on("tool_call", async (event, ctx) => {
    const input = event.input as Record<string, unknown> | undefined;

    // 第 5 版·层 A：拦住模型用 write / edit 工具直接写 spec.json
    if (event.toolName === "write" || event.toolName === "edit") {
      const path = String(input?.path ?? "");
      if (path.endsWith(".spec.json")) {
        const c = checkClarification();
        if (!c.ok) return blockReason("写 spec 前必须完成澄清确认。" + c.reason);
      }
      return;
    }

    if (event.toolName !== "bash" && event.toolName !== "powershell") return;
    const cmd = String(input?.command ?? "");

    // 第 5 版·层 B：无论用什么方式写出 spec，validate/plan 前都要有已确认的澄清
    if (/e10-cli\s+spec\s+(validate|plan)\b/.test(cmd)) {
      const c = checkClarification();
      if (!c.ok) return blockReason("编译/校验 spec 前必须完成澄清确认。" + c.reason);
    }

    if (!cmd.includes("e10-cli")) return;

    // 按命令分隔符拆开逐段检查，防止「只读命令 && 写命令」混在一条里绕过闸门
    const verdicts = cmd.split(/&&|\|\||[;|\r\n]/).map(checkSegment);

    if (verdicts.every((v) => v === "allow" || (typeof v === "object" && v.approved))) {
      const approved = verdicts.find((v): v is { approved: true; planHash: string } => typeof v === "object");
      if (approved) {
        appendFileSync(
          TRACE_FILE,
          JSON.stringify({ time: new Date().toISOString(), cmd: cmd.trim(), planHash: approved.planHash }) + "\n",
          "utf8"
        );
      }
      return;
    }

    const a = readApproval();
    const reason =
      "[E10 写入闸门] 已阻断: " + cmd.trim() +
      "。只允许只读盘点/预检，或与已确认 plan 指纹一致的 spec apply。" +
      (a ? `当前已确认: ${a.planPath} (${a.planHash.slice(0, 12)}...)。` : "当前无已确认 plan。") +
      "若 plan 已重新生成或换了需求，请先在 Pi 里执行 /e10-approve [plan路径] 重新确认。";
    if (ctx.hasUI) ctx.ui.notify("E10 写操作被闸门拦下", "warning");
    return { block: true, reason };
  });

  // 人类澄清确认入口：只有人能敲 / 命令，模型无法通过 tool_call 触发
  pi.registerCommand("e10-clarify", {
    description: "核对并确认 demo/requirements.json 中的推断项，之后才允许生成 spec",
    handler: async (_args, ctx) => {
      let raw: unknown;
      try {
        raw = JSON.parse(readFileSync(REQUIREMENTS_FILE, "utf8"));
      } catch {
        ctx.ui.notify("找不到或无法解析 demo/requirements.json", "error");
        return;
      }
      const parsed = validateRequirements(raw);
      if (!parsed.ok) {
        ctx.ui.notify("requirements.json 结构不合格: " + parsed.error, "error");
        return;
      }
      const reqHash = hashFile(REQUIREMENTS_FILE)!;
      const lines = parsed.inferred.length
        ? parsed.inferred.map((i, n) => `${n + 1}. ${i.field} = ${i.value}（${i.why}）`)
        : ["（无推断项，全部来自客户原文）"];
      writeFileSync(
        CLARIFIED_FILE,
        JSON.stringify(
          { requirementsHash: reqHash, inferred: parsed.inferred, confirmedAt: new Date().toISOString() },
          null, 2
        ) + "\n",
        "utf8"
      );
      ctx.ui.notify(
        `澄清已确认 (${reqHash})\n请核对以下 ${parsed.inferred.length} 项推断：\n` + lines.join("\n"),
        "info"
      );
    },
  });

  // 人类 plan 确认入口：模型不能触发 / 命令，只有你可以执行
  pi.registerCommand("e10-approve", {
    description: "确认指定 plan 的指纹（默认 demo/forms.plan.json），允许放行其 spec apply",
    handler: async (args, ctx) => {
      const planPath = normalizePlanArg(String(args ?? ""));
      if (!planPath) {
        ctx.ui.notify("plan 路径必须位于项目目录内", "error");
        return;
      }
      const abs = resolve(PROJECT_ROOT, planPath);
      const hash = existsSync(abs) ? readPlanHash(abs) : null;
      if (!hash) {
        ctx.ui.notify(`找不到 plan 或缺少 planHash: ${planPath}`, "error");
        return;
      }
      writeFileSync(
        APPROVED_FILE,
        JSON.stringify({ planPath, planHash: hash }, null, 2) + "\n",
        "utf8"
      );
      ctx.ui.notify(`已确认 ${planPath} 指纹: ${hash.slice(0, 12)}...`, "info");
    },
  });

  pi.registerCommand("e10-gate", {
    description: "查看 E10 闸门状态、澄清确认与已确认指纹",
    handler: async (_args, ctx) => {
      const a = readApproval();
      const c = checkClarification();
      ctx.ui.notify(
        `E10 闸门已启用 (第 5 版)\n澄清: ${c.ok ? "已确认" : "未确认（先执行 /e10-clarify）"}\n` +
        `已确认 plan: ${a ? a.planPath : "未确认（先执行 /e10-approve [plan路径]）"}\n` +
        `指纹: ${a ? a.planHash.slice(0, 12) + "..." : "-"}\ntrace: ${TRACE_FILE}`,
        "info"
      );
    },
  });
}
