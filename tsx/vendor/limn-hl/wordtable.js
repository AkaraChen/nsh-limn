import { TokenKind } from "./token.js";
function toAsciiLower(c) {
  return c >= 65 && c <= 90 ? c + 32 : c;
}
function mixWordTag(tag) {
  let h = tag >>> 0;
  h = (h ^ h >>> 16) >>> 0;
  h = Math.imul(h, 2146121005) >>> 0;
  return (h ^ h >>> 15) >>> 0;
}
function spanEquals(src, start, word, fold) {
  const n = word.length;
  if (!fold) {
    for (let i = 0;i < n; i++) {
      if (src.charCodeAt(start + i) !== word.charCodeAt(i))
        return false;
    }
    return true;
  }
  for (let i = 0;i < n; i++) {
    if (toAsciiLower(src.charCodeAt(start + i)) !== word.charCodeAt(i))
      return false;
  }
  return true;
}

export class WordTable {
  slotTag;
  slotKind;
  slotWord;
  mask;
  lenMask = new Uint32Array(128);
  maxLen = 0;
  foldCase;
  emptyTable;
  constructor(foldCase, ...groups) {
    this.foldCase = foldCase;
    const entries = new Map;
    for (const g of groups) {
      if (g.kind === TokenKind.Plain || g.words === "") {
        continue;
      }
      const parts = g.words.trim().split(/\s+/);
      for (const raw of parts) {
        if (raw === "" || raw.length > 255)
          continue;
        const word = foldCase ? raw.toLowerCase() : raw;
        entries.set(word, g.kind);
      }
    }
    if (entries.size === 0) {
      this.slotTag = new Int32Array(0);
      this.slotKind = new Uint8Array(0);
      this.slotWord = [];
      this.mask = 0;
      this.emptyTable = true;
      return;
    }
    let size = 16;
    while (size < Math.floor(entries.size * 5 / 2)) {
      size <<= 1;
    }
    const mask = size - 1;
    const slotTag = new Int32Array(size);
    const slotKind = new Uint8Array(size);
    const slotWord = new Array(size);
    let maxLen = 0;
    for (const [word, kind] of entries) {
      const n = word.length;
      if (n > maxLen)
        maxLen = n;
      const c0 = word.charCodeAt(0);
      if (n < 32 && c0 < 128) {
        this.lenMask[c0] |= 1 << n;
        if (foldCase && c0 >= 97 && c0 <= 122) {
          this.lenMask[c0 - 32] |= 1 << n;
        }
      }
      const cm = word.charCodeAt(n >> 1);
      const cl = word.charCodeAt(n - 1);
      const tag = c0 & 255 | (cm & 255) << 8 | (cl & 255) << 16 | n << 24 | 0;
      let idx = mixWordTag(tag) & mask;
      while (slotTag[idx] !== 0) {
        idx = idx + 1 & mask;
      }
      slotTag[idx] = tag;
      slotKind[idx] = kind;
      slotWord[idx] = word;
    }
    this.slotTag = slotTag;
    this.slotKind = slotKind;
    this.slotWord = slotWord;
    this.mask = mask;
    this.maxLen = maxLen;
    this.emptyTable = false;
  }
  isEmpty() {
    return this.emptyTable;
  }
  lookup(word) {
    return this.lookupSpan(word, 0, word.length);
  }
  lookupSpan(src, start, end) {
    const n = end - start;
    if (n <= 0 || n > this.maxLen) {
      return TokenKind.Plain;
    }
    let c0 = src.charCodeAt(start);
    if (n < 32 && c0 < 128 && (this.lenMask[c0] & 1 << n) === 0) {
      return TokenKind.Plain;
    }
    let cm = src.charCodeAt(start + (n >> 1));
    let cl = src.charCodeAt(end - 1);
    const fold = this.foldCase;
    if (fold) {
      if (c0 >= 65 && c0 <= 90)
        c0 += 32;
      if (cm >= 65 && cm <= 90)
        cm += 32;
      if (cl >= 65 && cl <= 90)
        cl += 32;
    }
    const tag = c0 & 255 | (cm & 255) << 8 | (cl & 255) << 16 | n << 24 | 0;
    const slotTag = this.slotTag;
    const mask = this.mask;
    let idx = mixWordTag(tag) & mask;
    while (true) {
      const st = slotTag[idx];
      if (st === 0)
        return TokenKind.Plain;
      if (st === tag) {
        if (n <= 3 && (c0 | cm | cl) < 128) {
          return this.slotKind[idx];
        }
        if (spanEquals(src, start, this.slotWord[idx], fold)) {
          return this.slotKind[idx];
        }
      }
      idx = idx + 1 & mask;
    }
  }
}
