import type { Registry } from "./engine.js";
/**
 * Guesses the canonical language name for src using O(1) prefix inspection
 * and a sparse int8 linear model. Returns "plain" for prose.
 */
export declare function detect(src: string): string;
/**
 * Guesses the canonical language name for src restricted to grammars
 * registered in reg (plus "plain").
 */
export declare function detectIn(src: string, reg: Registry): string;
