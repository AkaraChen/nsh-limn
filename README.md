# limn-nshm

Syntax highlighting for [Native Shell](https://nsh.dev) apps, from [limn](https://github.com/ekesti/limn).

`limn-nshm` is a thin, non-forked wrapper around [`limn-hl`](https://crates.io/crates/limn-hl) `0.3.1` (Rust) and [`limn-hl`](https://www.npmjs.com/package/limn-hl) `0.3.1` (npm, same upstream, same `TokenKind`). No upstream source is copied or modified.

- **Rust engine** (default): a native `nsh-limn` module that gives the `Editor` its per-line decorations and exposes tokenizing to TSX.
- **TSX fallback**: the upstream engine vendored from npm, so the module still highlights on hosts without a native module, including the web runtime.

Both engines agree: 209 of 209 test inputs tokenize to identical spans, and the web demo's code area is pixel-identical.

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

The decision is made once, at startup, and never re-done: if the host registered the `nsh-limn` native module, everything goes through Rust; otherwise everything goes through the vendored TSX engine. Until the decision resolves, editors render plain text, so nothing is highlighted twice or re-highlighted by a different engine.

## Measurements

Measured on the Linux host (AMD EPYC 9645) with limn's own sources as the corpus, 2026-12.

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
- `tsx/vendor/limn-hl/` — npm `limn-hl` `0.3.1` dist, unchanged; `scripts/vendor-limn-hl.sh` re-downloads it and refuses a different tarball.
- `demo/`, `demo-tsx/` — apps on the Rust engine and on the TSX engine; `nsh test` in each.
- `examples/line_tokens.rs` — tokenizing from plain Rust.
- `spike/` — the benchmarks and the report from the spike.

## License

MIT, see `LICENSE-MIT`. `limn-hl` is MIT, copyright its authors.
