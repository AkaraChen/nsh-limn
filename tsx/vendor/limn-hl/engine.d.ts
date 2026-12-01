import { type Token, TokenKind } from "./token.js";
/** Tokenizes src by calling e.emit for recognized spans. */
export type ScanFunc = (src: string, e: Emitter) => void;
/** Immutable language definition pairing a canonical name, aliases, and scanner function. */
export declare class Grammar {
    readonly name: string;
    readonly aliases: readonly string[];
    /** @internal */
    readonly scan: ScanFunc;
    constructor(name: string, scan: ScanFunc, ...aliases: readonly string[]);
}
/** Immutable lookup table of Grammars by canonical name and alias. */
export declare class Registry {
    private readonly byName;
    private readonly grammars;
    constructor(grammars?: Iterable<Grammar>);
    /** Returns a new Registry containing all grammars from this plus extra (overriding on conflict). */
    with(extra: Iterable<Grammar>): Registry;
    /** Looks up a Grammar by canonical name or alias (ASCII case-insensitive). */
    lookup(name: string): Grammar | undefined;
    /** Returns sorted canonical grammar names in the Registry. */
    names(): string[];
    /** Streams tokens for the named language, falling back to Plain if unknown. */
    eachToken(src: string, lang: string, fn: (tok: Token) => void): void;
    /** Streams tokens while fn returns true for the named language. */
    eachTokenWhile(src: string, lang: string, fn: (tok: Token) => boolean): void;
    /** Appends tokens for the named language onto dst. */
    tokenizeInto(dst: Token[], src: string, lang: string): Token[];
    /** Tokenizes src for the named language. */
    tokenize(src: string, lang: string): Token[];
}
declare class Sink {
    readonly reg: Registry | undefined;
    readonly srcLen: number;
    lastEnd: number;
    depth: number;
    defaultKind: TokenKind;
    hasPending: boolean;
    pendingStart: number;
    pendingEnd: number;
    pendingKind: TokenKind;
    stop: boolean;
    private readonly dst;
    private readonly fnEach;
    private readonly fnWhile;
    constructor(reg: Registry | undefined, srcLen: number, dst: Token[] | undefined, fnEach: ((tok: Token) => void) | undefined, fnWhile: ((tok: Token) => boolean) | undefined);
    emitBound(base: number, limit: number, start: number, end: number, kind: TokenKind): void;
    emitRaw(start: number, end: number, kind: TokenKind): void;
    fillGap(upTo: number): void;
    pushToken(start: number, end: number, kind: TokenKind): void;
    private flushPending;
    finish(): void;
}
/** Receives non-overlapping tokens from a scanner and forwards them to the engine. */
export declare class Emitter {
    private readonly s;
    private readonly base;
    private readonly limit;
    /** @internal */
    constructor(s: Sink, base: number, limit: number);
    /** Reports whether the consumer requested early termination (from eachTokenWhile). */
    stopped(): boolean;
    /** Emits a token for range [start, end) relative to the current scanner slice. */
    emit(start: number, end: number, kind: TokenKind): void;
    /** Looks up a Grammar by canonical name or alias in the active Registry. */
    lookup(name: string): Grammar | undefined;
    /** Delegates src.slice(start, end) to grammar with fallbackKind for unmatched gaps or fallback. */
    embed(src: string, start: number, end: number, grammar: Grammar | undefined, fallbackKind: TokenKind): void;
}
/** Streams tokens for src using grammar (and reg for embedded sub-languages). */
export declare function eachToken(src: string, grammar: Grammar | undefined, reg: Registry | undefined, fn: (tok: Token) => void): void;
/** Streams tokens while fn returns true, stopping early on false. */
export declare function eachTokenWhile(src: string, grammar: Grammar | undefined, reg: Registry | undefined, fn: (tok: Token) => boolean): void;
/** Appends tokens for src onto dst and returns dst. */
export declare function tokenizeInto(dst: Token[], src: string, grammar: Grammar | undefined, reg: Registry | undefined): Token[];
/** Tokenizes src into a newly allocated array of tokens. */
export declare function tokenize(src: string, grammar: Grammar | undefined, reg: Registry | undefined): Token[];
export {};
