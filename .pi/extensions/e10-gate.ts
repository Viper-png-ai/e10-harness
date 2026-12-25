/**
 * E10 低代码搭建 Harness · v7.1.0 扩展入口
 *
 * 核心状态机见 ../e10-core.mjs（与 Pi 解耦，tests/gate.test.mjs 可直接回归测试）。
 * 运行：cd e10-harness && pi --no-extensions --extension ./.pi/extensions/e10-gate.ts
 *
 * 人类确认命令：
 *   /e10-init               将兼容态固化为生产状态机（幂等）
 *   /e10-clarify            核对并确认 requirements.json（递增 epoch，旧批准自动失效）
 *   /e10-approve [plan路径]  确认 planHash / specHash / originHash 并绑定当前澄清
 *   /e10-gate               查看状态机、澄清与批准指纹
 *   /e10-trace              查看最近审计记录
 *   /e10-doctor             生产自检：治理锚点 / 认证 / 状态机 / 审计链
 */
import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { createGate, GATE_VERSION } from "../e10-core.mjs";

const PROJECT_ROOT = fileURLToPath(new URL("../../", import.meta.url));
const gate = createGate(PROJECT_ROOT);

function notify(ctx: any, text: string, level: "info" | "warning" | "error" = "info") {
  ctx?.ui?.notify?.(text, level);
}

export default function (pi: ExtensionAPI) {
  pi.on("tool_call", async (event, ctx) => {
    const input = event.input as Record<string, unknown> | undefined;
    const verdict = gate.evaluateToolCall(event.toolName, input);
    if (verdict?.block) {
      notify(ctx, "E10 写操作被闸门拦下", "warning");
      return { block: true, reason: verdict.reason };
    }
  });

  pi.registerCommand("e10-init", {
    description: "将兼容态固化为生产状态机（幂等，不递增 epoch）",
    handler: async (_args, ctx) => {
      const r = gate.init();
      notify(ctx, r.initialized
        ? `状态机已初始化 [epoch ${r.epoch}] → ${r.stateFile}`
        : `状态机已存在 [epoch ${r.epoch}]，无需重复初始化`, "info");
    },
  });

  pi.registerCommand("e10-clarify", {
    description: "核对并确认 requirements.json 的推断项，递增 epoch，旧批准自动失效",
    handler: async (_args, ctx) => {
      const r = gate.clarify();
      if (!r.ok) return notify(ctx, r.error || "澄清确认失败", "error");
      const lines = r.inferred.length
        ? r.inferred.map((i, n) => `${n + 1}. ${i.field} = ${i.value}（${i.why}）`)
        : ["（无推断项，全部来自客户原文）"];
      notify(
        ctx,
        `澄清已确认 [epoch ${r.epoch}] (${r.reqHash.short})\n旧 plan 批准已自动作废。\n请核对以下 ${r.inferred.length} 项推断：\n` + lines.join("\n"),
        "info"
      );
    },
  });

  pi.registerCommand("e10-approve", {
    description: "确认指定 plan（默认 demo/forms.plan.json）的指纹并绑定当前澄清 epoch",
    handler: async (args, ctx) => {
      const r = gate.approve(String(args ?? ""));
      if (!r.ok) return notify(ctx, r.error || "plan 确认失败", "error");
      notify(
        ctx,
        `已确认 ${r.approval.planPath} [epoch ${r.approval.epoch}]\nplanHash: ${r.approval.planHash.slice(0, 12)}...\nspecHash: ${r.approval.specHash.slice(0, 12)}...`,
        "info"
      );
    },
  });

  pi.registerCommand("e10-gate", {
    description: "查看 E10 闸门状态机、澄清与批准指纹",
    handler: async (_args, ctx) => {
      const s = gate.status();
      notify(
        ctx,
        `E10 闸门 ${s.version} · epoch ${s.epoch} · 治理锚点 ${s.governance.sealed ? (s.governance.ok ? "校验通过" : "漂移!") : "未封存"}\n` +
        `澄清: ${s.clarification.ok ? "已确认 (" + s.clarification.requirementsHash + ", " + s.clarification.inferredCount + " 项推断)" : "未确认（先执行 /e10-clarify）"}\n` +
        `已批准 plan: ${s.approval ? `${s.approval.planPath} (${s.approval.planHash.slice(0, 12)}..., ${s.approval.fresh ? "有效" : "已过期"})` : "无（先执行 /e10-approve [plan路径]）"}\n` +
        `审计: ${s.traceCount} 条 → ${s.traceFile}`,
        "info"
      );
    },
  });

  pi.registerCommand("e10-trace", {
    description: "查看最近 10 条带 planHash 的 apply 审计记录",
    handler: async (_args, ctx) => {
      try {
        const lines = readFileSync(gate.TRACE, "utf8").trim().split("\n").filter(Boolean).slice(-10);
        const rows = lines.map((l) => {
          const j = JSON.parse(l);
          return `#${j.seq ?? "-"} epoch=${j.epoch ?? "-"} req=${String(j.requirementsHash ?? "-").slice(0, 8)} plan=${String(j.planHash ?? "-").slice(0, 12)} ${j.time}`;
        });
        notify(ctx, "最近审计（" + rows.length + " 条）：\n" + (rows.join("\n") || "（空）"), "info");
      } catch {
        notify(ctx, "暂无审计记录", "info");
      }
    },
  });

  pi.registerCommand("e10-doctor", {
    description: "生产自检：治理锚点、认证、状态机、审计链",
    handler: async (_args, ctx) => {
      const d = gate.doctor();
      const lines = [
        `E10 生产自检 ${d.version}：${d.ready ? "READY" : "NEEDS ACTION"}`,
        `治理锚点: ${d.sealed ? (d.governanceOk ? "封存且校验通过" : "漂移") : "未封存"}`,
        `E10 认证: ${d.authOk ? "存在" : "缺失"}`,
        `状态机: ${d.statePersisted ? "已落盘" : "兼容态（建议执行 /e10-init）"} · epoch ${d.epoch}`,
        `澄清: ${d.clarificationOk ? "已确认" : "未确认"} · 批准: ${d.approvalFresh ? "有效" : "无/已过期"}`,
        `审计链: ${d.traceCount} 条 · seq ${d.traceChainOk ? "连续" : "不连续"}`,
      ];
      if (d.issues.length) lines.push("待处理: " + d.issues.join("；"));
      notify(ctx, lines.join("\n"), d.ready ? "info" : "warning");
    },
  });
}
