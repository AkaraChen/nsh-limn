import { type Registry } from "../engine.js";
import type { Theme } from "../theme.js";
import { type Token } from "../token.js";
/** Outer element emitted by HtmlRenderer. */
export type HtmlWrapper = "pre" | "code" | "none";
/** Options configuring an HtmlRenderer. */
export interface HtmlOptions {
    theme?: Theme;
    classes?: boolean;
    classPrefix?: string;
    wrapper?: HtmlWrapper;
    lineNumbers?: boolean;
}
/**
 * Reusable HTML renderer with precomputed per-token open tags.
 * Construct once per theme/style configuration and call highlight() or render().
 */
export declare class HtmlRenderer {
    private readonly prefix;
    private readonly wrapper;
    private readonly lineNumbers;
    private readonly openTags;
    private readonly blockStyle;
    private readonly gutterStyle;
    constructor(opts?: HtmlOptions);
    /** Tokenizes src using reg and returns HTML markup. */
    highlight(reg: Registry, src: string, lang: string): string;
    /** Renders pre-computed tokens for src as HTML markup. */
    render(src: string, tokens: readonly Token[], lang?: string): string;
    private buildGutter;
}
/** Generates stylesheet rules for theme matching HtmlRenderer with classes: true. */
export declare function css(theme: Theme | undefined, prefix?: string): string;
/** Generates --<prefix>-* CSS custom property declarations for theme. */
export declare function cssVars(theme: Theme | undefined, prefix?: string): string;
