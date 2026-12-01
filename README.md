# limn-nshm

Syntax highlighting for [Native Shell](https://nsh.dev) apps, from [limn](https://github.com/ekesti/limn).

`limn-nshm` is a thin wrapper around limn-hl `0.3.1`: the [crate](https://crates.io/crates/limn-hl) for Rust, and limn's own TSX source for the fallback (same upstream, same `TokenKind`). No upstream source is copied into this repository or modified.

- **Rust engine** (default): a native `nsh-limn` module that gives the `Editor` its per-line decorations and exposes tokenizing to TSX.
- **TSX fallback**: limn-hl's TSX engine, taken as an nshm dependency (see below), so the module still highlights on hosts without a native module, including the web runtime.

Both engines agree: in the spike, 209 of 209 test inputs tokenized to identical spans and the web demo's code area was pixel-identical; `examples/demo`'s tests keep checking that Rust `Limn.tokenize` equals the TSX `tokenize`.

## Installation

```sh
nsh add github:AkaraChen/nsh-limn
```

The core stays around 100 lines: `src/lib.rs` is 80 lines of code, `tsx/editor.tsx` is 58, excluding comments, tests and generated types.

## TSX usage

```tsx
import { Editor } from "nsh/editor"
import { Limn } from "nsh-limn/editor"

<Editor value={code} language="rust" highlighter={new Limn()} />
```

## Which engine runs

The decision is made once, at startup, and never re-done: if the host registered the `nsh-limn` native module, everything goes through Rust; otherwise everything goes through the TSX engine. Until the decision resolves, editors render plain text, so nothing is highlighted twice or re-highlighted by a different engine.

## Where the TSX engine comes from

`nsh.json` declares `"limn-hl": { "github": "AkaraChen/limn", "version": "^0.3" }`. `nsh add` / `nsh upgrade` install it like any TSX nshm and the app bundles limn's `js/src` from it: no npm, no `node_modules`, nothing copied here.

It comes from the fork `AkaraChen/limn`, tag `v0.3.1+nsh.1`, which is upstream `v0.3.1` plus one file, a root `nsh.json` exporting `limn-hl`, `limn-hl/lang`, `limn-hl/detect`, `limn-hl/theme`, `limn-hl/cursor` and `limn-hl/render` from `js/src`. Upstream `v0.3.1` has no root `nsh.json`, so `nsh` rejects it ("not an nshm: it has neither nsh.json nor Cargo.toml"), and `nsh add` runs no npm install for an nshm, so the npm package cannot be used either.

Once upstream ships that `nsh.json` in a release, change `"github"` to `"ekesti/limn"` (in `nsh.json` and in `examples/demo-tsx/nsh.json`), run `nsh upgrade`, and the fork is no longer needed.

## Measurements

Measured during the spike on the Linux host (AMD EPYC 9645) with limn's own sources as the corpus, 2026-12. The benchmarks are not kept in this repository.

| | |
|---|---|
| `limn-hl` on `wasm32-unknown-unknown` | builds in every feature combination tried; default build 375.8 KB, 187.4 KB gzipped, 0 imports |
| tokenize + split to lines, 5000 lines, native Rust | 1.99 ms median (2.3 ms with Editor decorations) |
| the same through the nsh module, 5000 lines | 24.1 ms tokenize, 21.4 ms decorations |
| TSX engine inside NSH's QuickJS, 5000 lines | ~115 ms per keystroke |
| TSX engine inside NSH's QuickJS, 500 lines | ~11.5 ms per keystroke |
| tokenizing each line alone instead of the whole text | 0.4% of TS lines get a different kind; Rust corpus 0% |

The TSX engine therefore needs debouncing or viewport chunking on large files. Viewport chunking cannot be exact: typing `/*` on line 1 recolors 4626 of the following 5000 lines, which no single viewport sees.

## Known limitation

On the web runtime the module finds out whether it was loaded as a native module by reading NSH's internal object `__nsh_browser_realm`, because a packaged web app has no import map and a dynamic import always fails there. This needs a public "is this module present" API upstream; until then an NSH rename would silently fall back to the TSX engine.

## Layout

- `src/lib.rs` — the native module and the Editor highlighter.
- `tsx/editor.tsx` — the `Limn` class, the engine decision, the fallback.
- `examples/demo/`, `examples/demo-tsx/` — apps on the Rust engine and on the TSX engine; `nsh test` in each.

## License

MIT, see `LICENSE-MIT`. `limn-hl` is MIT, copyright its authors.
