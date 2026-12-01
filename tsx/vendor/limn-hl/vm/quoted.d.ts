import type { Emitter } from "../engine.js";
import { TokenKind } from "../token.js";
import { type VMRule } from "./format.js";
export declare function quotedColonKind(src: string, end: number, base: TokenKind): TokenKind;
export declare function execQuoted(src: string, pos: number, r: VMRule, e: Emitter): boolean;
export declare function scanRawQuoted(src: string, bodyPos: number, q: number, multiline: boolean): number;
export declare function scanQuotedEscTail(src: string, start: number, escPos: number, q: number, multiline: boolean, kind: TokenKind, e: Emitter): number;
export declare function scanQuotedNonRaw(src: string, pos: number, scanStart: number, q: number, multiline: boolean, emitEsc: boolean, colonKey: boolean, emit: TokenKind, e: Emitter): number;
