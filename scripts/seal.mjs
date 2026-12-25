/**
 * 生成/刷新治理锚点 .pi/governance.json（仅由人类在终端执行，禁止由模型调用）
 * 用法：npm run seal
 */
import { createHash } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { GOVERNANCE_FILES, GATE_VERSION } from "../.pi/e10-core.mjs";

const root = resolve(import.meta.dirname, "..");
const files = {};
for (const rel of GOVERNANCE_FILES) {
  const abs = resolve(root, rel);
  // 锚点自身受防改写保护，但不做自引用哈希
  if (rel === ".pi/governance.json" || !existsSync(abs)) continue;
  // 规范化行尾，保证 Windows CRLF 与 Linux LF 封存结果一致
  const text = readFileSync(abs, "utf8").replace(/\r\n/g, "\n");
  files[rel] = createHash("sha256").update(text, "utf8").digest("hex");
}
const anchor = {
  schemaVersion: "e10.governance/v1",
  version: GATE_VERSION,
  sealedAt: new Date().toISOString(),
  files,
};
writeFileSync(resolve(root, ".pi/governance.json"), JSON.stringify(anchor, null, 2) + "\n", "utf8");
console.log(`已封存 ${Object.keys(files).length} 个治理文件（${GATE_VERSION}）→ .pi/governance.json`);
