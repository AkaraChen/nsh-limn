import type { Grammar } from "../engine.js";
import { TokenKind } from "../token.js";
import type { WordTable } from "../wordtable.js";
/** Lazily initializes and caches a Grammar singleton. */
export declare function onceGrammar(build: () => Grammar): () => Grammar;
/** Word table specification embedded in a compiled VM language spec. */
export interface VMWordTableSpec {
    readonly foldCase?: boolean;
    readonly groups: ReadonlyArray<{
        readonly kind: number;
        readonly words: string;
    }>;
}
/** Precompiled bytecode and pool specification for a VM-driven language grammar. */
export interface VMSpec {
    readonly name: string;
    readonly aliases?: readonly string[];
    readonly startMode?: number;
    readonly tables?: readonly VMWordTableSpec[];
    readonly strings?: readonly string[];
    readonly masks?: readonly string[];
    readonly embeds?: ReadonlyArray<() => Grammar>;
    readonly patCode?: readonly number[];
    readonly code: readonly number[];
}
export declare const OP_LIT = 0;
export declare const OP_WORD = 1;
export declare const OP_NUMBER = 2;
export declare const OP_QUOTED = 3;
export declare const OP_COMMENT = 4;
export declare const OP_PAT = 5;
export declare const PAT_OP_RET = 0;
export declare const PAT_OP_LIT = 1;
export declare const PAT_OP_LIT_FOLD = 2;
export declare const PAT_OP_CLASS = 3;
export declare const PAT_OP_SPAN = 4;
export declare const PAT_OP_ANY_UTF8 = 5;
export declare const PAT_OP_ASSERT = 6;
export declare const PAT_OP_CHOICE = 7;
export declare const PAT_OP_COMMIT = 8;
export declare const PAT_OP_JUMP = 9;
export declare const PAT_OP_LOOK = 10;
export declare const PAT_OP_MARK = 11;
export declare const PAT_OP_EMIT = 12;
export declare const PAT_OP_EMIT_TABLE = 13;
export declare const PAT_OP_EMBED = 14;
export declare const PAT_OP_BALANCED = 15;
export declare const PAT_OP_UNTIL = 16;
export declare const PAT_OP_SCAN_FENCE_CLOSE = 17;
export declare const PAT_OP_SCAN_DELIM_CLOSE = 18;
export declare const PAT_OP_SCAN_INLINE_CLOSE = 19;
export declare const PAT_OP_SCAN_LINE_CLOSE = 20;
export declare const PAT_OP_SCAN_INDENT_BLOCK = 21;
export declare const PAT_OP_LINE_CONT_LIMIT = 22;
export declare const PAT_OP_SET_LIMIT = 23;
export declare const PAT_OP_TABLE_HAS = 24;
export declare const PAT_OP_STD_NUM = 25;
export declare const PAT_OP_SKIP_TO_LIMIT = 26;
export declare const PAT_OP_SCAN_ESCAPE = 27;
export declare const HDR_AT_LINE_START: number;
export declare const HDR_PREV_MASK: number;
export declare const HDR_PREV_INVERT: number;
export declare const HDR_TRANS: number;
export declare const LF_CASE_INSENSITIVE: number;
export declare const LF_REQUIRE_SPACE_AFTER: number;
export declare const LF_HAS_NEXT_MASK: number;
export declare const WF_REQUIRE_TABLE_HIT: number;
export declare const WF_CALL_PAREN: number;
export declare const WF_BANG_MACRO: number;
export declare const WF_HAS_FALLBACK: number;
export declare const WF_HAS_WORD_TRANS: number;
export declare const WF_HAS_KWD_TRANS: number;
export declare const WC_BEFORE_TABLE = 0;
export declare const WC_ON_TABLE_HIT = 1;
export declare const WC_ON_FALLBACK = 2;
export declare const NF_DOT_LEADING: number;
export declare const QESC_NONE = 0;
export declare const QESC_BACKSLASH_SKIP = 1;
export declare const QESC_BACKSLASH = 2;
export declare const QESC_DOUBLED = 3;
export declare const QF_ESC_MASK = 3;
export declare const QF_MULTILINE: number;
export declare const QF_TRIPLE: number;
export declare const QF_HAS_PREFIX: number;
export declare const QF_PREFIX_FOLD: number;
export declare const QF_COLON_KEY: number;
export declare const CF_BLOCK: number;
export declare const CF_NESTED: number;
export declare const CF_EMIT_TODO: number;
export declare const MF_HAS_LIT_GUARD: number;
export declare const MF_HAS_DEFAULT_KIND: number;
export declare const MF_HAS_NEWLINE_TRANS: number;
export declare const MF_HAS_DEFAULT_TRANS: number;
export declare const MF_HAS_FAST_IDENT: number;
export declare const MF_HAS_IDENT_GUARD: number;
export declare const MF_HAS_FAST_QUOTED: number;
export declare const MF_HAS_NUM_TRANS: number;
export declare const TR_STAY = 0;
export declare const TR_SET = 1;
export declare const TR_PUSH = 2;
export declare const TR_POP = 3;
export declare const TR_RESET = 4;
export declare const TR_POP_RECONSUME = 5;
export declare const TR_PUSH_RET = 6;
export declare const TR_SET_RECONSUME = 7;
export declare const ACT_SKIP_WS = 0;
export declare const ACT_SKIP_WS_NL = 1;
export declare const ACT_DEFAULT_RUN = 2;
export declare const ACT_NEWLINE = 3;
export declare const ACT_IDENT_SIMPLE = 4;
export declare const ACT_IDENT_FAST = 5;
export declare const ACT_IDENT_GUARD = 6;
export declare const ACT_NUMBER_FAST = 7;
export declare const ACT_POP_RECONSUME = 8;
export declare const ACT_QUOTED_FAST0 = 9;
export declare const ACT_QUOTED_FAST1 = 10;
export declare const ACT_LIT_GUARD = 11;
export declare const ACT_EMIT_SINGLE_BASE = 12;
export declare const ACT_EMIT_TRANS_BASE = 29;
export declare const ACT_DIRECT_BASE = 45;
export declare const ACT_CHAIN_BASE = 160;
export declare const MAX_EMIT_TRANS_SLOTS = 16;
export declare const EMPTY_MASK: Uint8Array<ArrayBuffer>;
/** Decodes an IR v2 range-encoded mask string ([lo0, hi0, lo1, hi1, ...]) into a 256-byte lookup table. */
export declare function makeMask(s: string): Uint8Array;
export declare function hasMask(m: Uint8Array, ch: number): boolean;
export interface VMTrans {
    readonly op: number;
    readonly mode: number;
    readonly retMode: number;
}
export declare const STAY_TRANS: VMTrans;
export interface VMWordTrans {
    readonly word: string;
    readonly trans: VMTrans;
}
export interface VMWordCheck {
    readonly when: number;
    readonly kind: TokenKind;
    readonly skipTable: number;
    readonly guard: Uint8Array;
    readonly patOff: number;
}
export interface VMRule {
    readonly op: number;
    readonly hdr: number;
    readonly prevMask: Uint8Array;
    readonly trans: VMTrans;
    readonly emit: TokenKind;
    readonly sub8: number;
    readonly lits: readonly string[];
    readonly litsLower: readonly string[];
    readonly nextMask: Uint8Array;
    readonly contMask: Uint8Array;
    readonly tableIdx: number;
    readonly fallbackKind: TokenKind;
    readonly wordTrans: readonly VMWordTrans[];
    readonly kwdTrans: VMTrans;
    readonly checks: readonly VMWordCheck[];
    readonly quoteByte: number;
    readonly open: string;
    readonly closeStr: string;
    readonly patOff: number;
}
export interface FastIdentInfo {
    readonly cont: Uint8Array;
    readonly tableIdx: number;
    readonly simple: boolean;
    readonly bangMacro: boolean;
    readonly callParen: boolean;
    readonly checks: readonly VMWordCheck[];
    readonly fallbackKind: TokenKind;
    readonly wtFirstMask: Uint8Array;
    readonly wordTrans: readonly VMWordTrans[];
    readonly nonTableWtMask: Uint8Array;
    readonly nonTableWordTrans: readonly VMWordTrans[];
    readonly kwdTrans: VMTrans;
    readonly trans: VMTrans;
}
export declare const DISABLED_FAST_IDENT: FastIdentInfo;
export interface FastQuotedInfo {
    readonly stop: Uint8Array;
    readonly quoteByte: number;
    readonly emit: TokenKind;
    readonly escMode: number;
    readonly multiline: boolean;
    readonly colonKey: boolean;
    readonly trans: VMTrans;
}
export declare const DISABLED_FAST_QUOTED: FastQuotedInfo;
export interface FastSingleLit {
    readonly emit: TokenKind;
    readonly trans: VMTrans;
}
export interface FastLitGuard {
    readonly mask: Uint8Array;
    readonly chainIdx: number;
    readonly emit: TokenKind;
    readonly trans: VMTrans;
}
export interface CompiledMode {
    readonly action: Uint8Array;
    readonly guardChain: Uint8Array;
    readonly identGuardMask: Uint8Array;
    readonly litGuards: readonly FastLitGuard[];
    readonly chains: readonly Uint8Array[];
    readonly defaultKind: TokenKind;
    readonly newlineTr: VMTrans;
    readonly defaultTr: VMTrans;
    readonly numTrans: VMTrans;
    readonly fastIdent: FastIdentInfo;
    readonly fastQuoted: readonly [FastQuotedInfo, FastQuotedInfo];
    readonly fastSingle: readonly FastSingleLit[];
}
export interface CompiledVM {
    readonly tables: readonly WordTable[];
    readonly strings: readonly string[];
    readonly stringsLower: readonly string[];
    readonly masks: readonly Uint8Array[];
    readonly patCode: Uint8Array;
    readonly rules: readonly VMRule[];
    readonly modes: readonly CompiledMode[];
    readonly embeds: ReadonlyArray<() => Grammar>;
    readonly startMode: number;
}
export interface ExecResult {
    end: number;
    tr: VMTrans;
}
export declare const execRes: ExecResult;
export declare function isWordSpace(c: number): boolean;
export declare function isBangMacroAt(src: string, end: number): boolean;
export declare function skipHSpace(src: string, pos: number): number;
export declare function matchPrefixFold(src: string, pos: number, lowerPat: string): boolean;
export declare function skipCodePoint(src: string, pos: number): number;
export declare function wtTag(first: number, last: number, len: number): number;
export declare function lookupWordTransSpan(src: string, start: number, end: number, list: readonly VMWordTrans[]): VMWordTrans | undefined;
