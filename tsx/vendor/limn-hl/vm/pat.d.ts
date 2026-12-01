import type { Emitter } from "../engine.js";
import { type CompiledVM } from "./format.js";
export declare function execPatMatch(src: string, pos: number, cm: CompiledVM, off: number): boolean;
export declare function runPat(src: string, startPos: number, limit: number, startOff: number, cm: CompiledVM, e: Emitter | undefined): number;
