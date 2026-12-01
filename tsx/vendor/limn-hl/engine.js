import { TokenKind } from "./token.js";
const MAX_EMBED_DEPTH = 16;

export class Grammar {
  name;
  aliases;
  scan;
  constructor(name, scan, ...aliases) {
    this.name = name.toLowerCase();
    this.aliases = [...aliases];
    this.scan = scan;
  }
}

export class Registry {
  byName = new Map;
  grammars = [];
  constructor(grammars = []) {
    const seen = new Map;
    for (const g of grammars) {
      if (!g || g.name === "") {
        continue;
      }
      const canon = g.name.toLowerCase();
      const idx = seen.get(canon);
      if (idx !== undefined) {
        this.grammars[idx] = g;
      } else {
        seen.set(canon, this.grammars.length);
        this.grammars.push(g);
      }
      this.byName.set(canon, g);
      for (const alias of g.aliases) {
        if (alias !== "") {
          this.byName.set(alias.toLowerCase(), g);
        }
      }
    }
  }
  with(extra) {
    return new Registry([...this.grammars, ...extra]);
  }
  lookup(name) {
    if (name === "") {
      return;
    }
    return this.byName.get(name) ?? this.byName.get(name.toLowerCase());
  }
  names() {
    return this.grammars.map((g) => g.name).sort();
  }
  eachToken(src, lang, fn) {
    eachToken(src, this.lookup(lang), this, fn);
  }
  eachTokenWhile(src, lang, fn) {
    eachTokenWhile(src, this.lookup(lang), this, fn);
  }
  tokenizeInto(dst, src, lang) {
    return tokenizeInto(dst, src, this.lookup(lang), this);
  }
  tokenize(src, lang) {
    return tokenize(src, this.lookup(lang), this);
  }
}

class Sink {
  reg;
  srcLen;
  lastEnd = 0;
  depth = 0;
  defaultKind = TokenKind.Plain;
  hasPending = false;
  pendingStart = 0;
  pendingEnd = 0;
  pendingKind = TokenKind.Plain;
  stop = false;
  dst;
  fnEach;
  fnWhile;
  constructor(reg, srcLen, dst, fnEach, fnWhile) {
    this.reg = reg;
    this.srcLen = srcLen;
    this.dst = dst;
    this.fnEach = fnEach;
    this.fnWhile = fnWhile;
  }
  emitBound(base, limit, start, end, kind) {
    if (this.stop) {
      return;
    }
    const clampedStart = start < 0 ? 0 : start;
    let absStart = base + clampedStart;
    let absEnd = base + end;
    if (absEnd > limit) {
      absEnd = limit;
    }
    if (absStart < this.lastEnd) {
      absStart = this.lastEnd;
    }
    if (absStart >= absEnd) {
      return;
    }
    const dst = this.dst;
    if (dst !== undefined) {
      if (absStart > this.lastEnd) {
        const def = this.defaultKind;
        if (kind === def) {
          if (this.hasPending && this.pendingKind === def) {
            this.pendingEnd = absEnd;
          } else {
            if (this.hasPending) {
              dst.push({ start: this.pendingStart, end: this.pendingEnd, kind: this.pendingKind });
            }
            this.pendingStart = this.lastEnd;
            this.pendingEnd = absEnd;
            this.pendingKind = def;
            this.hasPending = true;
          }
        } else {
          if (this.hasPending && this.pendingKind === def) {
            dst.push({ start: this.pendingStart, end: absStart, kind: def });
          } else {
            if (this.hasPending) {
              dst.push({ start: this.pendingStart, end: this.pendingEnd, kind: this.pendingKind });
            }
            dst.push({ start: this.lastEnd, end: absStart, kind: def });
          }
          this.pendingStart = absStart;
          this.pendingEnd = absEnd;
          this.pendingKind = kind;
          this.hasPending = true;
        }
      } else if (this.hasPending && this.pendingKind === kind) {
        this.pendingEnd = absEnd;
      } else {
        if (this.hasPending) {
          dst.push({ start: this.pendingStart, end: this.pendingEnd, kind: this.pendingKind });
        }
        this.pendingStart = absStart;
        this.pendingEnd = absEnd;
        this.pendingKind = kind;
        this.hasPending = true;
      }
      this.lastEnd = absEnd;
      return;
    }
    if (absStart > this.lastEnd) {
      this.pushToken(this.lastEnd, absStart, this.defaultKind);
      if (this.stop) {
        return;
      }
    }
    this.pushToken(absStart, absEnd, kind);
    this.lastEnd = absEnd;
  }
  emitRaw(start, end, kind) {
    if (start < end) {
      this.pushToken(start, end, kind);
    }
  }
  fillGap(upTo) {
    if (this.stop || upTo <= this.lastEnd) {
      return;
    }
    const clamped = upTo > this.srcLen ? this.srcLen : upTo;
    if (clamped > this.lastEnd) {
      this.pushToken(this.lastEnd, clamped, this.defaultKind);
      this.lastEnd = clamped;
    }
  }
  pushToken(start, end, kind) {
    if (this.hasPending) {
      if (this.pendingKind === kind && this.pendingEnd === start) {
        this.pendingEnd = end;
        return;
      }
      this.flushPending();
      if (this.stop) {
        return;
      }
    }
    this.pendingStart = start;
    this.pendingEnd = end;
    this.pendingKind = kind;
    this.hasPending = true;
  }
  flushPending() {
    this.hasPending = false;
    const tok = {
      start: this.pendingStart,
      end: this.pendingEnd,
      kind: this.pendingKind
    };
    if (this.dst !== undefined) {
      this.dst.push(tok);
    } else if (this.fnEach !== undefined) {
      this.fnEach(tok);
    } else if (this.fnWhile !== undefined) {
      if (!this.fnWhile(tok)) {
        this.stop = true;
      }
    }
  }
  finish() {
    if (!this.stop && this.lastEnd < this.srcLen) {
      this.pushToken(this.lastEnd, this.srcLen, this.defaultKind);
      this.lastEnd = this.srcLen;
    }
    if (!this.stop && this.hasPending) {
      this.flushPending();
    }
  }
}

export class Emitter {
  s;
  base;
  limit;
  constructor(s, base, limit) {
    this.s = s;
    this.base = base;
    this.limit = limit;
  }
  stopped() {
    return this.s.stop;
  }
  emit(start, end, kind) {
    if (start < end) {
      this.s.emitBound(this.base, this.limit, start, end, kind);
    }
  }
  lookup(name) {
    if (this.s.reg === undefined || name === "") {
      return;
    }
    return this.s.reg.lookup(name);
  }
  embed(src, start, end, grammar, fallbackKind) {
    const s = this.s;
    if (s.stop || start >= end) {
      return;
    }
    const clampedStart = start < 0 ? 0 : start;
    const clampedEnd = end > src.length ? src.length : end;
    if (clampedStart >= clampedEnd) {
      return;
    }
    let absStart = this.base + clampedStart;
    let absEnd = this.base + clampedEnd;
    if (absEnd > this.limit) {
      absEnd = this.limit;
    }
    if (absStart < s.lastEnd) {
      absStart = s.lastEnd;
    }
    if (absStart >= absEnd) {
      return;
    }
    s.fillGap(absStart);
    if (grammar === undefined || s.depth >= MAX_EMBED_DEPTH) {
      s.emitRaw(absStart, absEnd, fallbackKind);
      s.lastEnd = absEnd;
      return;
    }
    const prevKind = s.defaultKind;
    s.defaultKind = fallbackKind;
    s.depth++;
    const child = new Emitter(s, absStart, absEnd);
    grammar.scan(src.slice(clampedStart, clampedEnd), child);
    s.depth--;
    s.fillGap(absEnd);
    s.defaultKind = prevKind;
  }
}
function runScan(src, grammar, reg, dst, fnEach, fnWhile) {
  if (src.length === 0) {
    return;
  }
  const s = new Sink(reg, src.length, dst, fnEach, fnWhile);
  if (grammar !== undefined) {
    const root = new Emitter(s, 0, src.length);
    grammar.scan(src, root);
  }
  s.finish();
}
export function eachToken(src, grammar, reg, fn) {
  if (src.length === 0) {
    return;
  }
  runScan(src, grammar, reg, undefined, fn, undefined);
}
export function eachTokenWhile(src, grammar, reg, fn) {
  if (src.length === 0) {
    return;
  }
  runScan(src, grammar, reg, undefined, undefined, fn);
}
export function tokenizeInto(dst, src, grammar, reg) {
  if (src.length === 0) {
    return dst;
  }
  runScan(src, grammar, reg, dst, undefined, undefined);
  return dst;
}
export function tokenize(src, grammar, reg) {
  if (src.length === 0) {
    return [];
  }
  const dst = [];
  runScan(src, grammar, reg, dst, undefined, undefined);
  return dst;
}
