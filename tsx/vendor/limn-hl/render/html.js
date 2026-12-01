import { tokenize } from "../engine.js";
import { KIND_COUNT, kindName, TokenKind } from "../token.js";

export class HtmlRenderer {
  prefix;
  wrapper;
  lineNumbers;
  openTags;
  blockStyle;
  gutterStyle;
  constructor(opts = {}) {
    const prefix = opts.classPrefix && opts.classPrefix !== "" ? opts.classPrefix : "limn";
    const classes = Boolean(opts.classes);
    const wrapper = opts.wrapper ?? "pre";
    const lineNumbers = Boolean(opts.lineNumbers) && wrapper === "pre";
    this.prefix = prefix;
    this.wrapper = wrapper;
    this.lineNumbers = lineNumbers;
    this.openTags = buildOpenTags(prefix, classes, opts.theme);
    this.blockStyle = !classes && wrapper !== "none" ? buildBlockStyle(opts.theme, wrapper, lineNumbers) : "";
    this.gutterStyle = !classes && lineNumbers ? buildGutterStyle(opts.theme) : "";
  }
  highlight(reg, src, lang) {
    const toks = tokenize(src, reg.lookup(lang), reg);
    return this.render(src, toks, lang);
  }
  render(src, tokens, lang = "") {
    let out = "";
    if (this.wrapper !== "none") {
      const tag = this.wrapper === "code" ? "code" : "pre";
      out += `<${tag} class="${this.prefix}`;
      if (lang !== "") {
        out += ` ${this.prefix}-lang-${escapeAttr(lang)}`;
      }
      if (this.lineNumbers) {
        out += ` ${this.prefix}-numbered`;
      }
      out += '"';
      if (lang !== "") {
        out += ` data-lang="${escapeAttr(lang)}"`;
      }
      if (this.blockStyle !== "") {
        out += ` style="${this.blockStyle}"`;
      }
      out += ">";
      if (this.wrapper === "pre") {
        if (this.lineNumbers) {
          let lines = 1;
          let pos = 0;
          while ((pos = src.indexOf(`
`, pos)) >= 0) {
            lines++;
            pos++;
          }
          out += this.buildGutter(lines);
        }
        out += "<code>";
      }
    }
    for (let i = 0;i < tokens.length; i++) {
      const tok = tokens[i];
      const text = src.slice(tok.start, tok.end);
      const open = this.openTags[tok.kind];
      if (open === "") {
        out += escapeHTML(text);
      } else {
        out += open + escapeHTML(text) + "</span>";
      }
    }
    if (this.wrapper === "pre") {
      out += "</code></pre>";
    } else if (this.wrapper === "code") {
      out += "</code>";
    }
    return out;
  }
  buildGutter(lines) {
    let out = `<span class="${this.prefix}-numbers" aria-hidden="true"`;
    if (this.gutterStyle !== "") {
      out += ` style="${this.gutterStyle}"`;
    }
    out += ">";
    for (let i = 1;i <= lines; i++) {
      if (i > 1)
        out += `
`;
      out += String(i);
    }
    return out + "</span>";
  }
}
function buildOpenTags(prefix, classes, theme) {
  const tags = new Array(KIND_COUNT).fill("");
  const cols = theme?.tokens;
  for (let k = 1;k < KIND_COUNT; k++) {
    const kind = k;
    if (classes) {
      tags[k] = `<span class="${prefix}-${kindName(kind)}">`;
      continue;
    }
    const col = cols?.[k] ?? "";
    if (col === "" && kind !== TokenKind.Comment) {
      continue;
    }
    if (col !== "") {
      tags[k] = kind === TokenKind.Comment ? `<span style="color:${col};font-style:italic">` : `<span style="color:${col}">`;
    } else {
      tags[k] = '<span style="font-style:italic">';
    }
  }
  return tags;
}
function buildBlockStyle(theme, wrapper, lineNumbers) {
  const parts = [];
  if (wrapper === "pre") {
    if (lineNumbers)
      parts.push("display:flex");
    parts.push("white-space:pre", "overflow:auto");
  }
  if (theme !== undefined) {
    if (theme.scheme)
      parts.push(`color-scheme:${theme.scheme}`);
    if (theme.bg !== "")
      parts.push(`background:${theme.bg}`);
    if (theme.fg !== "")
      parts.push(`color:${theme.fg}`);
  }
  return parts.join(";");
}
function buildGutterStyle(theme) {
  let s = "padding-right:1em;text-align:right;user-select:none";
  if (theme !== undefined) {
    const col = themeNumColor(theme);
    if (col !== "")
      s += `;color:${col}`;
  }
  return s;
}
function themeNumColor(theme) {
  return theme.numbers !== "" ? theme.numbers : theme.tokens[TokenKind.Comment] ?? "";
}
export function css(theme, prefix = "") {
  if (theme === undefined) {
    return "";
  }
  const p = prefix === "" ? "limn" : prefix;
  let out = "";
  if (theme.scheme || theme.bg !== "" || theme.fg !== "") {
    out += `.${p} {`;
    if (theme.scheme)
      out += ` color-scheme: ${theme.scheme};`;
    if (theme.bg !== "")
      out += ` background: ${theme.bg};`;
    if (theme.fg !== "")
      out += ` color: ${theme.fg};`;
    out += ` }
`;
  }
  const num = themeNumColor(theme);
  if (num !== "") {
    out += `.${p}-numbers { color: ${num}; }
`;
  }
  for (let k = 1;k < KIND_COUNT; k++) {
    const kind = k;
    const col = theme.tokens[k] ?? "";
    if (col === "" && kind !== TokenKind.Comment) {
      continue;
    }
    out += `.${p}-${kindName(kind)} {`;
    if (col !== "")
      out += ` color: ${col};`;
    if (kind === TokenKind.Comment)
      out += " font-style: italic;";
    out += ` }
`;
  }
  return out;
}
export function cssVars(theme, prefix = "") {
  if (theme === undefined) {
    return "";
  }
  const p = prefix === "" ? "limn" : prefix;
  let out = "";
  if (theme.bg !== "")
    out += `--${p}-bg: ${theme.bg};
`;
  if (theme.fg !== "")
    out += `--${p}-fg: ${theme.fg};
`;
  const num = themeNumColor(theme);
  if (num !== "")
    out += `--${p}-numbers: ${num};
`;
  for (let k = 1;k < KIND_COUNT; k++) {
    const col = theme.tokens[k] ?? "";
    if (col === "")
      continue;
    out += `--${p}-${kindName(k)}: ${col};
`;
  }
  return out;
}
function escapeHTML(s) {
  let out = "";
  let last = 0;
  for (let i = 0;i < s.length; i++) {
    const ch = s.charCodeAt(i);
    let rep;
    if (ch === 38)
      rep = "&amp;";
    else if (ch === 60)
      rep = "&lt;";
    else if (ch === 62)
      rep = "&gt;";
    else
      continue;
    out += s.slice(last, i) + rep;
    last = i + 1;
  }
  return last === 0 ? s : out + s.slice(last);
}
function escapeAttr(s) {
  let out = "";
  let last = 0;
  for (let i = 0;i < s.length; i++) {
    const ch = s.charCodeAt(i);
    let rep;
    if (ch === 38)
      rep = "&amp;";
    else if (ch === 60)
      rep = "&lt;";
    else if (ch === 62)
      rep = "&gt;";
    else if (ch === 34)
      rep = "&#34;";
    else
      continue;
    out += s.slice(last, i) + rep;
    last = i + 1;
  }
  return last === 0 ? s : out + s.slice(last);
}
