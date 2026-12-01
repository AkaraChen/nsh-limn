import { Grammar } from "../engine.js";
import { type VMSpec } from "./format.js";
/** Decodes a precompiled VMSpec into a reusable Grammar. */
export declare function buildVMGrammar(spec: VMSpec): Grammar;
