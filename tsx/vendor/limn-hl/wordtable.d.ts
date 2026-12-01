import { TokenKind } from "./token.js";
/** Associates a whitespace-separated list of words with a TokenKind. */
export interface WordGroup {
    readonly kind: TokenKind;
    readonly words: string;
}
/**
 * Compact open-addressed lookup table for language keywords, types, and constants,
 * performing zero string allocations on both hits and misses.
 */
export declare class WordTable {
    private readonly slotTag;
    private readonly slotKind;
    private readonly slotWord;
    private readonly mask;
    private readonly lenMask;
    private readonly maxLen;
    private readonly foldCase;
    private readonly emptyTable;
    constructor(foldCase: boolean, ...groups: readonly WordGroup[]);
    /** Reports whether the table contains no words. */
    isEmpty(): boolean;
    /** Returns the TokenKind for word, or TokenKind.Plain if absent. */
    lookup(word: string): TokenKind;
    /** Returns the TokenKind for src.slice(start, end) with zero string allocation. */
    lookupSpan(src: string, start: number, end: number): TokenKind;
}
