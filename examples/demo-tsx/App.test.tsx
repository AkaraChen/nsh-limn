// A TSX-only app: its runner has no nsh-limn module, so the engine is tsx,
// and the colors must be the ones demo/App.test.tsx sees with the Rust engine.
import { expect, open, test } from "nsh/test";
import { limnEngine } from "../../tsx/editor";

test("no Rust module here, so the engine is tsx", async () => {
  expect(await limnEngine()).toBe("tsx");
});

test("the editors get the same colors as with the Rust engine", async () => {
  const app = await open("./App.tsx", { platform: "linux", width: 1000, height: 900 });
  await app.waitFor("text:engine: tsx · limn-hl 0.3.1");
  await app.waitUntil(() => app.spanStyle("text:interface").color.toLowerCase().startsWith("#8250df"));
  const style = (t: string) => app.spanStyle(t);
  for (const t of ["text:interface", "text:fn main", "text:Counts words", 'text:"The the THE quick fox"', "text:0x2a"])
    console.log("STYLE", t, JSON.stringify(style(t)));
  expect(style("text:fn main").color.toLowerCase()).toMatch(/^#8250df/);
  expect(style("text:Counts words").italic).toBe(true);
  expect(style('text:"The the THE quick fox"').color.toLowerCase()).toMatch(/^#116329/);
  expect(style("text:0x2a").color.toLowerCase()).toMatch(/^#953800/);
});

test("useLimnEditor falls back to decorations: limn's colors, not the built-in Go highlighting", async () => {
  const app = await open("./App.tsx", { platform: "linux", width: 1000, height: 900 });
  await app.waitFor("text:engine: tsx · limn-hl 0.3.1");
  await app.waitUntil(() => app.spanStyle("text:package main //").color.toLowerCase().startsWith("#8250df"));
  // Same as the Rust engine's highlighter in demo/: `struct` a keyword, `p` plain.
  expect(app.spanStyle("text:struct {").color.toLowerCase()).toMatch(/^#8250df/);
  expect(app.spanStyle("text:p *Point").color.toLowerCase()).toMatch(/^#0a0a0a/);
});
