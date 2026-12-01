// `nsh test` builds a headless runner with nsh-limn linked: the Rust engine.
import { expect, open, test } from "nsh/test";
import { Limn } from "nsh-limn";
import { tokenize } from "../tsx/vendor/limn-hl/index.js";
import { all } from "../tsx/vendor/limn-hl/lang.js";
import { limnEngine } from "nsh-limn/editor";
import { RUST, TS } from "./sample";

test("the Rust module is linked, so the engine is rust", async () => {
  expect(await limnEngine()).toBe("rust");
});

test("Rust Limn.tokenize equals npm limn-hl tokenize (same colors either engine)", () => {
  const reg = all();
  for (const [code, lang] of [[RUST, "rs"], [TS, "ts"], ['let s = "中文😀"; // é\n/* 多行\n注释 */', "rs"]]) {
    const ts = tokenize(code, reg.lookup(lang), reg).map((t) => ({ start: t.start, end: t.end, kind: t.kind }));
    expect(Limn.tokenize(code, lang)).toEqual(ts);
  }
});

test("the editors are colored by limn", async () => {
  const app = await open("./App.tsx", { platform: "linux", width: 1000, height: 800 });
  await app.waitFor("text:engine: rust · limn-hl 0.3.1");
  // Colored as the Editor colors its tokens (light palette): keyword, comment, string, number.
  await app.waitUntil(() => app.spanStyle("text:interface").color.toLowerCase().startsWith("#8250df"));
  const style = (t: string) => app.spanStyle(t);
  for (const t of ["text:interface", "text:fn main", "text:Counts words", 'text:"The the THE quick fox"', "text:0x2a"])
    console.log("STYLE", t, JSON.stringify(style(t)));
  expect(style("text:interface").color.toLowerCase()).toMatch(/^#8250df/);
  expect(style("text:Counts words").italic).toBe(true);
  expect(style('text:"The the THE quick fox"').color.toLowerCase()).toMatch(/^#116329/);
  expect(style("text:0x2a").color.toLowerCase()).toMatch(/^#953800/);
});

test("useLimnEditor: with the Rust engine limn is the Editor's own highlighter", async () => {
  const spans = ["text:package main //", "text:struct {", "text:int; Label", "text:string `", "text:`json", "text:float64 {", "text:true, []", "text:[]int{", "text:Println(s", "text:nil, true", "text:Point{X", "text:Norm() float64", "text:p *Point"];
  const builtin = await open("./Builtin.tsx", { platform: "linux", width: 800, height: 300 });
  await builtin.waitUntil(() => builtin.spanStyle("text:package").color.toLowerCase().startsWith("#8250df"));
  const control = spans.map((t) => builtin.spanStyle(t).color);
  const app = await open("./App.tsx", { platform: "linux", width: 1000, height: 900 });
  await app.waitFor("text:engine: rust · limn-hl 0.3.1");
  await app.waitUntil(() => app.spanStyle("text:package").color.toLowerCase().startsWith("#8250df"));
  const ours = spans.map((t) => app.spanStyle(t).color);
  spans.forEach((t, i) => console.log("GO", t, "builtin", control[i], "limn", ours[i]));
  // limn says `struct` is a keyword and the receiver `p` plain; NSH's built-in Go highlighting says
  // built-in and attr. Seeing limn's answer proves the Editor runs limn's Rust highlighter.
  expect(control[1].toLowerCase()).toMatch(/^#0a7285/);
  expect(ours[1].toLowerCase()).toMatch(/^#8250df/);
  expect(ours[12]).not.toBe(control[12]);
});
