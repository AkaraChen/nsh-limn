import { type Registry } from "../engine.js";
import type { Theme } from "../theme.js";
import { type Token } from "../token.js";
/** Options configuring an AnsiRenderer. */
export interface AnsiOptions {
    theme?: Theme;
    italicComments?: boolean;
}
/**
 * Reusable 24-bit ANSI truecolor renderer with precomputed escape sequences.
 * Construct once per theme configuration and call highlight() or render().
 */
export declare class AnsiRenderer {
    private readonly seqs;
    constructor(opts?: AnsiOptions);
    /** Tokenizes src using reg and returns 24-bit ANSI truecolor output. */
    highlight(reg: Registry, src: string, lang: string): string;
    /** Renders pre-computed tokens for src with 24-bit ANSI escape sequences. */
    render(src: string, tokens: readonly Token[]): string;
}
