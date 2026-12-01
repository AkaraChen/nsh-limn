import type { Theme } from "../theme.js";
/** Built-in light theme. */
export declare const defaultTheme: Theme;
/** Built-in dark theme. */
export declare const dark: Theme;
/** GitHub's light default theme. */
export declare const githubLight: Theme;
/** GitHub's dark default theme. */
export declare const githubDark: Theme;
/** GitHub's dark dimmed theme. */
export declare const githubDim: Theme;
/** Catppuccin Latte light theme. */
export declare const catppuccinLatte: Theme;
/** Catppuccin Mocha dark theme. */
export declare const catppuccinMocha: Theme;
/** Everforest Light Medium theme. */
export declare const everforestLight: Theme;
/** Everforest Dark Medium theme. */
export declare const everforestDark: Theme;
/** Gruvbox Light theme. */
export declare const gruvboxLight: Theme;
/** Gruvbox Dark theme. */
export declare const gruvboxDark: Theme;
/** Solarized Light theme. */
export declare const solarizedLight: Theme;
/** Solarized Dark theme. */
export declare const solarizedDark: Theme;
/** Geist Light theme. */
export declare const geistLight: Theme;
/** Geist Dark theme. */
export declare const geistDark: Theme;
/** VS Code Light Modern theme. */
export declare const vscodeLightModern: Theme;
/** VS Code Dark Modern theme. */
export declare const vscodeDarkModern: Theme;
/** Tokyo Night theme. */
export declare const tokyoNight: Theme;
/** Nord theme. */
export declare const nord: Theme;
/** Dracula theme. */
export declare const dracula: Theme;
/** Monokai theme. */
export declare const monokai: Theme;
/** Atom One Light theme. */
export declare const oneLight: Theme;
/** Atom One Dark theme. */
export declare const atomDark: Theme;
/** Night Owl theme. */
export declare const nightOwl: Theme;
/** Vesper theme. */
export declare const vesper: Theme;
/** Undefined dark theme. */
export declare const undefinedTheme: Theme;
/** Sorted list of all built-in theme names. */
export declare const NAMES: readonly string[];
/** Returns all built-in theme names in sorted order. */
export declare function names(): string[];
/** Looks up a built-in theme by name (case-insensitive, trimmed). */
export declare function byName(name: string): Theme | undefined;
