export const TokenKind = {
  Plain: 0,
  Keyword: 1,
  Type: 2,
  Constant: 3,
  Number: 4,
  String: 5,
  Escape: 6,
  Comment: 7,
  Func: 8,
  Variable: 9,
  Property: 10,
  Operator: 11,
  Punctuation: 12,
  Section: 13,
  Inserted: 14,
  Deleted: 15,
  Error: 16
};
export const KIND_COUNT = 17;
export const KIND_NAMES = [
  "plain",
  "kwd",
  "type",
  "const",
  "num",
  "str",
  "esc",
  "cmnt",
  "func",
  "var",
  "prop",
  "oper",
  "punct",
  "section",
  "ins",
  "del",
  "err"
];
export function kindName(kind) {
  return KIND_NAMES[kind] ?? "plain";
}
export function splitLines(src, tokens) {
  if (src.length === 0) {
    return [];
  }
  const lines = [[]];
  for (let i = 0;i < tokens.length; i++) {
    const tok = tokens[i];
    let cur = tok.start < 0 ? 0 : tok.start;
    const end = tok.end > src.length ? src.length : tok.end;
    while (cur < end) {
      const nl = src.indexOf(`
`, cur);
      if (nl < 0 || nl >= end) {
        lines[lines.length - 1].push({ start: cur, end, kind: tok.kind });
        break;
      }
      if (nl > cur) {
        lines[lines.length - 1].push({ start: cur, end: nl, kind: tok.kind });
      }
      lines.push([]);
      cur = nl + 1;
    }
  }
  return lines;
}
