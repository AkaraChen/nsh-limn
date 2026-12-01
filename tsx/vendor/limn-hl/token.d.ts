/** Semantic token categories emitted by limn scanners. */
export declare const TokenKind: {
    readonly Plain: 0;
    readonly Keyword: 1;
    readonly Type: 2;
    readonly Constant: 3;
    readonly Number: 4;
    readonly String: 5;
    readonly Escape: 6;
    readonly Comment: 7;
    readonly Func: 8;
    readonly Variable: 9;
    readonly Property: 10;
    readonly Operator: 11;
    readonly Punctuation: 12;
    readonly Section: 13;
    readonly Inserted: 14;
    readonly Deleted: 15;
    readonly Error: 16;
};
export type TokenKind = (typeof TokenKind)[keyof typeof TokenKind];
/** Total number of built-in TokenKind values. */
export declare const KIND_COUNT = 17;
/** Short lowercase names indexed by TokenKind. */
export declare const KIND_NAMES: readonly string[];
/** Returns the short lowercase name of kind (e.g. "kwd", "str"). */
export declare function kindName(kind: TokenKind): string;
/** Contiguous UTF-16 code-unit span [start, end) with a TokenKind. */
export interface Token {
    readonly start: number;
    readonly end: number;
    readonly kind: TokenKind;
}
/**
 * Groups tokens by '\n' line boundaries, splitting tokens that span newlines
 * and omitting the '\n' characters while preserving exact offsets into src.
 */
export declare function splitLines(src: string, tokens: readonly Token[]): Token[][];
