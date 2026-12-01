// Parity of npm limn-hl@0.3.1 against crates.io limn-hl 0.3.1 (Rust, via `dump`):
// every upstream fixture (all 85 languages), the bench corpus and a non-ASCII case.
import { readFileSync, writeFileSync, mkdirSync, readdirSync, rmSync, copyFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { tokenize } from "limn-hl";
import { all } from "limn-hl/lang";
const here = new URL(".", import.meta.url).pathname;
const dir = here + "../cases";
rmSync(dir, { recursive: true, force: true });
mkdirSync(dir);
let n = 0;
for (const f of readdirSync(here + "../../../../fixtures/tokens")) {
  for (const c of JSON.parse(readFileSync(here + "../../../../fixtures/tokens/" + f, "utf8"))) writeFileSync(`${dir}/${n++}.${c.lang}`, c.src);
}
for (const f of readdirSync(here + "../corpus")) copyFileSync(`${here}../corpus/${f}`, `${dir}/corpus-${f}`);
writeFileSync(`${dir}/nonascii.rs`, 'let s = "中文😀"; // é ü 🎉\nfn f() -> &str { "Ωmega" }\n/* 多行\n注释 */ let x = 1;\n');
execFileSync(here + "../target/release/dump", [dir]);
const reg = all();
let cases = 0, same = 0, tokens = 0;
const bad = [];
for (const f of readdirSync(dir).filter((f) => !f.endsWith(".rust"))) {
  const src = readFileSync(`${dir}/${f}`, "utf8");
  const ts = tokenize(src, reg.lookup(f.split(".").pop()), reg).map((t) => `${t.start} ${t.end} ${t.kind}\n`).join("");
  const rs = readFileSync(`${dir}/${f}.rust`, "utf8");
  cases++; tokens += rs.split("\n").length - 1;
  if (ts === rs) same++; else bad.push(f);
}
console.log(`parity: ${same}/${cases} inputs identical (${tokens} Rust tokens compared, offsets in UTF-16)`);
if (bad.length) console.log("differ:", bad.join(" "));
