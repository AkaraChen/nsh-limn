// nsh-limn/editor: limn's tokens as Editor decorations.
//
// One decision, made once per engine before anything is colored: the Rust
// module ("nsh-limn", limn-hl from crates.io) when this host registered it,
// else npm limn-hl in TSX
// (its published dist, vendored unchanged in ./vendor by scripts/vendor-limn-hl.sh). Both are limn-hl 0.3.1 from one upstream and give
// the same tokens (UTF-16 offsets, TokenKind numbers), so the same colors.
import { computed, signal, type Accessor } from "nsh";
import type { EditorDecoration, EditorToken } from "nsh/base";
import { tokenize as tokenizeTs, type Token } from "./vendor/limn-hl/index.js";
import { all } from "./vendor/limn-hl/lang.js";

export type LimnEngine = "rust" | "tsx";
type Tokenize = (code: string, language: string) => readonly Token[];
interface NativeLimn {
  tokenize: Tokenize;
  install(languages: string[]): Promise<void>;
}

// A dynamic import, so that a host without the module (a package run by another
// app's host, a TSX-only runner) rejects at run time instead of failing to load.
// Keep the specifier literal: a computed one makes the web packager keep all of
// nsh/base (16.1 MB instead of 9.6 MB, measured). The packaged web runtime
// resolves native modules through per-import facades, not an import map, so a
// dynamic import misses there and the module is found in the realm's table: an
// internal of NSH 0.6 (see the report).
const realm = (globalThis as { __nsh_browser_realm?: { modules: Map<string, unknown> } }).__nsh_browser_realm;
const native: Promise<unknown> = import("nsh-limn" as string).catch((e) => realm?.modules.get("nsh-limn") ?? Promise.reject(e));

/** The engine of this app, decided once: Rust where the host links nsh-limn, else TSX. */
export const limn: Promise<{ engine: LimnEngine; tokenize: Tokenize; native: NativeLimn | null }> = native.then(
  (m) => ({ engine: "rust" as const, tokenize: (m as { Limn: NativeLimn }).Limn.tokenize, native: (m as { Limn: NativeLimn }).Limn }),
  () => {
    const registry = all();
    const tokenize: Tokenize = (code, language) => tokenizeTs(code, registry.lookup(language), registry);
    return { engine: "tsx" as const, tokenize, native: null };
  },
);

/** The Editor token of each limn TokenKind (by number), as the Rust crate's `editor_token`. */
export const EDITOR_TOKENS: readonly (EditorToken | null)[] = [
  null, "keyword", "built", "number", "number", "string", "string", "comment",
  "title", "attr", "attr", null, null, "title", null, "deletion", "deletion",
];

/** Decorations coloring `tokens` of `code` (UTF-16 offsets) as the Editor colors its tokens. */
export function toDecorations(code: string, tokens: readonly Token[]): EditorDecoration[] {
  const out: EditorDecoration[] = [];
  let line = 0;
  let lineStart = 0;
  let scanned = 0;
  const at = (offset: number) => {
    for (; scanned < offset; scanned++) if (code.charCodeAt(scanned) === 10) (line++, (lineStart = scanned + 1));
    return { line, column: offset - lineStart };
  };
  for (const t of tokens) {
    const token = EDITOR_TOKENS[t.kind];
    if (token) out.push({ range: { start: at(t.start), end: at(t.end) }, token });
  }
  return out;
}

/** Decorations for an Editor with `highlighting={false}`: plain until the engine is known, then every edit. */
export function useLimnDecorations(code: Accessor<string>, language: string): Accessor<EditorDecoration[]> {
  const ready = signal<{ tokenize: Tokenize } | null>(null);
  limn.then((l) => ready.set(l));
  return computed(() => {
    const l = ready();
    return l ? toDecorations(code(), l.tokenize(code(), language)) : [];
  });
}

/** Editor props coloring `code()` with limn. Rust engine: limn becomes the Editor's own highlighter of
 *  `language` (in Rust, no JS per edit). TSX engine: decorations. Undecided: plain, never both. */
export function useLimnEditor(code: Accessor<string>, language: string) {
  const engine = signal<LimnEngine | null>(null);
  limn.then(async (l) => (await l.native?.install([language]), engine.set(l.engine)));
  const decorations = useLimnDecorations(code, language);
  return computed(() =>
    engine() === "rust" ? { language, highlighting: true } : { highlighting: false, decorations: engine() ? decorations() : [] },
  );
}

/** Which engine colors this app's editors (for display and tests). */
export async function limnEngine(): Promise<LimnEngine> {
  return (await limn).engine;
}
