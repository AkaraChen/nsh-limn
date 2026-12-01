import type { Emitter } from "./engine.js";
/** Reports whether UTF-16 code unit c can start an ASCII or non-ASCII identifier. */
export declare function isIdentStart(c: number): boolean;
/** Reports whether UTF-16 code unit c can continue an ASCII or non-ASCII identifier. */
export declare function isIdentCont(c: number): boolean;
/** Reports whether code unit c is an ASCII decimal digit. */
export declare function isDigit(c: number): boolean;
/** Reports whether code unit c is an ASCII hexadecimal digit. */
export declare function isHexDigit(c: number): boolean;
/** Scanner cursor over a source string. */
export declare class Cursor {
    readonly src: string;
    pos: number;
    constructor(src: string, pos?: number);
    eof(): boolean;
    peek(): number;
    hasPrefix(prefix: string): boolean;
    skipWhitespace(): void;
    scanUntil(delim: string): boolean;
    scanUntilByte(code: number): boolean;
    scanQuoted(quoteCode: number, multiline: boolean, raw: boolean): void;
    scanBalanced(openCode: number, closeCode: number, handleQuotes: boolean): boolean;
    scanNestedComment(open: string, close: string): void;
}
/** Emits comment span [start, end) highlighting standalone TODO/FIXME/BUG/XXX/HACK markers as Error. */
export declare function emitCommentWithTodo(src: string, start: number, end: number, e: Emitter): void;
/** Scans a numeric literal (decimal, 0x/0b/0o, leading-dot float, exponent, suffix). */
export declare function scanNumber(src: string, pos: number): number;
/** Scans a backslash escape sequence starting at '\\' in src at pos. */
export declare function scanEscape(src: string, pos: number): number;
/** Reports whether the next non-horizontal-whitespace char at pos is '('. */
export declare function hasCallParen(src: string, pos: number): boolean;
