import { Registry } from "../engine.js";
export { ada, antlr, asm, astro, awk, bash, bat, c, clojure, cmake, cpp, cs, css, dart, diff, docker, elixir, elm, erlang, fortran, fsharp, gleam, glsl, go, graphql, groovy, haskell, hcl, html, http, ini, java, js, json, jsx, julia, kt, lean, lisp, log, lua, make, matlab, md, mermaid, nginx, nix, ocaml, pascal, perl, php, plain, powershell, prisma, prolog, proto, py, r, rb, regex, rs, rst, scala, scheme, scss, solidity, sparql, sql, svelte, swift, tcl, tex, thrift, toml, ts, tsx, typst, vb, verilog, vhdl, vue, wgsl, xml, yaml, zig, } from "./grammars.js";
/** Returns an immutable Registry containing every built-in language and alias. */
export declare function all(): Registry;
/** Returns sorted canonical names of all built-in languages. */
export declare function names(): string[];
