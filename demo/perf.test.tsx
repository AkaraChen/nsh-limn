// Q2 inside NSH's own JS engine: one full tokenize + decorations per edit,
// with whatever engine this runner decided (rust in demo/, tsx in demo-tsx/).
// One test per measurement: NSH stops a JS call after 2 s.
import { test } from "nsh/test";
import { limn, toDecorations } from "nsh-limn/editor";
import { C_500_rs, C_5000_rs, C_500_ts, C_5000_ts } from "./corpus";

const median = (f: () => void, n: number) => {
  f();
  const d: number[] = [];
  for (let i = 0; i < n; i++) { const t = performance.now(); f(); d.push(performance.now() - t); }
  d.sort((a, b) => a - b);
  return `median ${d[n >> 1].toFixed(2)} ms  p95 ${d[Math.floor((n - 1) * 0.95)].toFixed(2)} ms  min ${d[0].toFixed(2)} ms (n=${n})`;
};

for (const [name, code, lang] of [["500.rs", C_500_rs, "rs"], ["5000.rs", C_5000_rs, "rs"], ["500.ts", C_500_ts, "ts"], ["5000.ts", C_5000_ts, "ts"]] as const) {
  const n = code.length > 100_000 ? 5 : 30;
  test(`${name} tokenize`, async () => {
    const { engine, tokenize } = await limn;
    console.log(`PERF ${engine} ${name} tokenize      ${median(() => tokenize(code, lang), n)}`);
  });
  test(`${name} toDecorations`, async () => {
    const { engine, tokenize } = await limn;
    const tokens = tokenize(code, lang);
    console.log(`PERF ${engine} ${name} toDecorations ${median(() => toDecorations(code, tokens), n)}  (${tokens.length} tokens)`);
  });
}
