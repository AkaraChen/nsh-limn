import type { Emitter } from "../engine.js";
import { type CompiledVM, type VMRule, type VMWordCheck } from "./format.js";
/** Evaluates word lookahead checks matching `when`, returning the matched TokenKind or -1 if none matched. */
export declare function matchWordChecks(src: string, pos: number, end: number, checks: readonly VMWordCheck[], when: number, cm: CompiledVM): number;
export declare function execRule(src: string, pos: number, lineStart: boolean, r: VMRule, cm: CompiledVM, e: Emitter): boolean;
