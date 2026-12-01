// Q2, TS fallback: npm limn-hl@0.3.1 on the same files (Node's V8, and Bun's JSC with `bun bench.mjs`).
import { readFileSync, writeFileSync } from "node:fs";
import { tokenize, splitLines } from "limn-hl";
import { all } from "limn-hl/lang";
const reg = all();
const t0 = performance.now();
tokenize("fn main() {}", reg.lookup("rs"), reg);
console.log(`cold first tokenize (grammar decode, rs): ${(performance.now() - t0).toFixed(3)} ms`);
for (const path of process.argv.slice(2)) {
  if (path === "--dump") continue;
  const src = readFileSync(path, "utf8");
  const g = reg.lookup(path.split(".").pop());
  const time = (n, f) => {
    for (let i = 0; i < 20; i++) f();
    const d = [];
    for (let i = 0; i < n; i++) { const t = performance.now(); f(); d.push((performance.now() - t) * 1000); }
    d.sort((a, b) => a - b);
    return `min ${d[0].toFixed(1)} µs  median ${d[n >> 1].toFixed(1)} µs  p95 ${d[Math.floor(n * 0.95)].toFixed(1)} µs (n=${n})`;
  };
  const n = src.length > 100000 ? 200 : 2000;
  const toks = tokenize(src, g, reg);
  console.log(`== ${path}: ${toks.length} tokens`);
  console.log(`  tokenize                  ${time(n, () => tokenize(src, g, reg))}`);
  console.log(`  tokenize + splitLines     ${time(n, () => splitLines(src, tokenize(src, g, reg)))}`);
  if (process.argv.includes("--dump")) writeFileSync(path + ".ts-tokens.json", JSON.stringify(toks.map((t) => [t.start, t.end, t.kind])));
}
