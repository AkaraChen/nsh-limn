import { Grammar } from "../engine.js";
import { TokenKind } from "../token.js";
import { WordTable } from "../wordtable.js";
import {
  ACT_IDENT_FAST,
  ACT_IDENT_SIMPLE,
  CF_BLOCK,
  DISABLED_FAST_IDENT,
  DISABLED_FAST_QUOTED,
  EMPTY_MASK,
  HDR_PREV_MASK,
  HDR_TRANS,
  LF_HAS_NEXT_MASK,
  makeMask,
  MF_HAS_DEFAULT_KIND,
  MF_HAS_DEFAULT_TRANS,
  MF_HAS_FAST_IDENT,
  MF_HAS_FAST_QUOTED,
  MF_HAS_IDENT_GUARD,
  MF_HAS_LIT_GUARD,
  MF_HAS_NEWLINE_TRANS,
  MF_HAS_NUM_TRANS,
  OP_COMMENT,
  OP_LIT,
  OP_NUMBER,
  OP_PAT,
  OP_QUOTED,
  OP_WORD,
  QESC_BACKSLASH,
  QESC_BACKSLASH_SKIP,
  QF_COLON_KEY,
  QF_ESC_MASK,
  QF_HAS_PREFIX,
  QF_MULTILINE,
  QF_PREFIX_FOLD,
  STAY_TRANS,
  TR_POP_RECONSUME,
  TR_PUSH,
  TR_PUSH_RET,
  TR_STAY,
  WF_BANG_MACRO,
  WF_CALL_PAREN,
  WF_HAS_FALLBACK,
  WF_HAS_KWD_TRANS,
  WF_HAS_WORD_TRANS,
  wtTag
} from "./format.js";
import { scanVM } from "./scan.js";
function readTrans(rd) {
  let op = rd.code[rd.p++];
  if (op === TR_STAY || op === TR_POP_RECONSUME) {
    return { op, mode: 0, retMode: 255 };
  }
  const mode = rd.code[rd.p++];
  let retMode = 255;
  if (op === TR_PUSH_RET) {
    retMode = rd.code[rd.p++];
    op = TR_PUSH;
  }
  return { op, mode, retMode };
}
function readWordTrans(rd, strs) {
  const cnt = rd.code[rd.p++];
  const wt = [];
  for (let i = 0;i < cnt; i++) {
    const word = strs[rd.code[rd.p++]];
    const trans = readTrans(rd);
    wt.push({ word, trans });
  }
  return wt;
}
function compileVM(spec) {
  const tables = (spec.tables ?? []).map((ts) => new WordTable(!!ts.foldCase, ...ts.groups.map((g) => ({ kind: g.kind, words: g.words }))));
  const strings = spec.strings ?? [];
  const stringsLower = strings.map((s) => s.toLowerCase());
  const masks = (spec.masks ?? []).map(makeMask);
  const patCode = Uint8Array.from(spec.patCode ?? []);
  const rd = { code: spec.code, p: 0 };
  const numRules = rd.code[rd.p++];
  const numModes = rd.code[rd.p++];
  const rules = [];
  for (let i = 0;i < numRules; i++) {
    const op = rd.code[rd.p++];
    const hdr = rd.code[rd.p++];
    const prevMask = hdr & HDR_PREV_MASK ? masks[rd.code[rd.p++]] : EMPTY_MASK;
    const trans = hdr & HDR_TRANS ? readTrans(rd) : STAY_TRANS;
    let emit = TokenKind.Plain;
    let sub8 = 0;
    let lits = [];
    let litsLower = [];
    let nextMask = EMPTY_MASK;
    let contMask = EMPTY_MASK;
    let tableIdx = -1;
    let fallbackKind = TokenKind.Plain;
    let wordTrans = [];
    let kwdTrans = STAY_TRANS;
    let checks = [];
    let quoteByte = 0;
    let open = "";
    let closeStr = "";
    let patOff = 0;
    switch (op) {
      case OP_LIT: {
        emit = rd.code[rd.p++];
        sub8 = rd.code[rd.p++];
        const cnt = rd.code[rd.p++];
        lits = new Array(cnt);
        litsLower = new Array(cnt);
        for (let j = 0;j < cnt; j++) {
          const s = strings[rd.code[rd.p++]];
          lits[j] = s;
          litsLower[j] = s.toLowerCase();
        }
        if (sub8 & LF_HAS_NEXT_MASK)
          nextMask = masks[rd.code[rd.p++]];
        break;
      }
      case OP_WORD: {
        sub8 = rd.code[rd.p++];
        contMask = masks[rd.code[rd.p++]];
        const tIdx = rd.code[rd.p++];
        if (tIdx !== 255)
          tableIdx = tIdx;
        if (sub8 & WF_HAS_FALLBACK)
          fallbackKind = rd.code[rd.p++];
        if (sub8 & WF_HAS_WORD_TRANS) {
          wordTrans = readWordTrans(rd, strings);
        }
        if (sub8 & WF_HAS_KWD_TRANS) {
          kwdTrans = readTrans(rd);
        }
        const nChecks = sub8 >>> 6;
        if (nChecks > 0) {
          checks = new Array(nChecks);
          for (let j = 0;j < nChecks; j++) {
            const chkHdr = rd.code[rd.p++];
            const skipT = rd.code[rd.p++];
            const guard = masks[rd.code[rd.p++]];
            const cPatOff = rd.code[rd.p++] | rd.code[rd.p++] << 8;
            checks[j] = {
              when: chkHdr & 3,
              kind: chkHdr >>> 2,
              skipTable: skipT === 255 ? -1 : skipT,
              guard,
              patOff: cPatOff
            };
          }
        }
        break;
      }
      case OP_NUMBER:
        sub8 = rd.code[rd.p++];
        break;
      case OP_QUOTED:
        quoteByte = rd.code[rd.p++];
        emit = rd.code[rd.p++];
        sub8 = rd.code[rd.p++];
        if (sub8 & QF_HAS_PREFIX) {
          const sIdx = rd.code[rd.p++];
          open = sub8 & QF_PREFIX_FOLD ? stringsLower[sIdx] : strings[sIdx];
        }
        break;
      case OP_COMMENT:
        sub8 = rd.code[rd.p++];
        if (sub8 & CF_BLOCK) {
          open = strings[rd.code[rd.p++]];
          closeStr = strings[rd.code[rd.p++]];
        } else {
          const cnt = rd.code[rd.p++];
          lits = new Array(cnt);
          for (let j = 0;j < cnt; j++)
            lits[j] = strings[rd.code[rd.p++]];
        }
        break;
      case OP_PAT:
        patOff = rd.code[rd.p++] | rd.code[rd.p++] << 8;
        break;
    }
    rules.push({
      op,
      hdr,
      prevMask,
      trans,
      emit,
      sub8,
      lits,
      litsLower,
      nextMask,
      contMask,
      tableIdx,
      fallbackKind,
      wordTrans,
      kwdTrans,
      checks,
      quoteByte,
      open,
      closeStr,
      patOff
    });
  }
  const modes = [];
  for (let mi = 0;mi < numModes; mi++) {
    const mflags = rd.code[rd.p++];
    const defaultKind = mflags & MF_HAS_DEFAULT_KIND ? rd.code[rd.p++] : TokenKind.Plain;
    const newlineTr = mflags & MF_HAS_NEWLINE_TRANS ? readTrans(rd) : STAY_TRANS;
    const defaultTr = mflags & MF_HAS_DEFAULT_TRANS ? readTrans(rd) : STAY_TRANS;
    let fastIdent = DISABLED_FAST_IDENT;
    if (mflags & MF_HAS_FAST_IDENT) {
      const r = rules[rd.code[rd.p++]];
      let wtFirstMask = EMPTY_MASK;
      let nonTableWtMask = EMPTY_MASK;
      const nonTableWordTrans = [];
      if (r.wordTrans.length > 0) {
        wtFirstMask = new Uint8Array(256);
        for (const wt of r.wordTrans) {
          const wlen = wt.word.length;
          if (wlen === 0)
            continue;
          const tag = wtTag(wt.word.charCodeAt(0) & 255, wt.word.charCodeAt(wlen - 1) & 255, wlen);
          wtFirstMask[tag] = 1;
          if (r.tableIdx < 0 || tables[r.tableIdx].lookup(wt.word) === TokenKind.Plain) {
            if (nonTableWtMask === EMPTY_MASK)
              nonTableWtMask = new Uint8Array(256);
            nonTableWtMask[tag] = 1;
            nonTableWordTrans.push(wt);
          }
        }
      }
      const simple = r.checks.length === 0 && r.fallbackKind === TokenKind.Plain && r.trans.op === TR_STAY && r.kwdTrans.op === TR_STAY && nonTableWordTrans.length === 0;
      fastIdent = {
        cont: r.contMask,
        tableIdx: r.tableIdx,
        simple,
        bangMacro: (r.sub8 & WF_BANG_MACRO) !== 0,
        callParen: (r.sub8 & WF_CALL_PAREN) !== 0,
        checks: r.checks,
        fallbackKind: r.fallbackKind,
        wtFirstMask,
        wordTrans: r.wordTrans,
        nonTableWtMask,
        nonTableWordTrans,
        kwdTrans: r.kwdTrans,
        trans: r.trans
      };
    }
    let identGuardMask = EMPTY_MASK;
    const guardChain = new Uint8Array(256);
    if (mflags & MF_HAS_IDENT_GUARD) {
      identGuardMask = masks[rd.code[rd.p++]];
      const cnt = rd.code[rd.p++];
      for (let j = 0;j < cnt; j++) {
        const b = rd.code[rd.p++];
        guardChain[b] = rd.code[rd.p++];
      }
    }
    const litGuards = [];
    if (mflags & MF_HAS_LIT_GUARD) {
      const cnt = rd.code[rd.p++];
      for (let j = 0;j < cnt; j++) {
        const b = rd.code[rd.p++];
        const mask = masks[rd.code[rd.p++]];
        const chainIdx = rd.code[rd.p++];
        const emit = rd.code[rd.p++];
        const trans = readTrans(rd);
        guardChain[b] = j;
        litGuards.push({ mask, chainIdx, emit, trans });
      }
    }
    const fastQuoted = [
      DISABLED_FAST_QUOTED,
      DISABLED_FAST_QUOTED
    ];
    if (mflags & MF_HAS_FAST_QUOTED) {
      const cnt = rd.code[rd.p++];
      for (let j = 0;j < cnt; j++) {
        const rIdx = rd.code[rd.p++];
        const r = rules[rIdx];
        const escMode = r.sub8 & QF_ESC_MASK;
        const multiline = (r.sub8 & QF_MULTILINE) !== 0;
        const stop = new Uint8Array(256);
        stop[r.quoteByte] = 1;
        if (escMode === QESC_BACKSLASH_SKIP || escMode === QESC_BACKSLASH) {
          stop[92] = 1;
        }
        if (!multiline)
          stop[10] = 1;
        fastQuoted[j] = {
          stop,
          quoteByte: r.quoteByte,
          emit: r.emit,
          escMode,
          multiline,
          colonKey: (r.sub8 & QF_COLON_KEY) !== 0,
          trans: r.trans
        };
      }
    }
    const numTrans = mflags & MF_HAS_NUM_TRANS ? readTrans(rd) : STAY_TRANS;
    const slCount = rd.code[rd.p++];
    const fastSingle = new Array(slCount);
    for (let j = 0;j < slCount; j++) {
      const emit = rd.code[rd.p++];
      fastSingle[j] = { emit, trans: readTrans(rd) };
    }
    const chainCount = rd.code[rd.p++];
    const chains = new Array(chainCount);
    for (let j = 0;j < chainCount; j++) {
      const clen = rd.code[rd.p++];
      const arr = new Uint8Array(clen);
      for (let k = 0;k < clen; k++)
        arr[k] = rd.code[rd.p++];
      chains[j] = arr;
    }
    const action = new Uint8Array(256);
    for (let b = 0;b < 256; ) {
      const cnt = rd.code[rd.p++];
      let val = rd.code[rd.p++];
      if (val === ACT_IDENT_FAST && fastIdent.simple)
        val = ACT_IDENT_SIMPLE;
      action.fill(val, b, b + cnt);
      b += cnt;
    }
    modes.push({
      action,
      guardChain,
      identGuardMask,
      litGuards,
      chains,
      defaultKind,
      newlineTr,
      defaultTr,
      numTrans,
      fastIdent,
      fastQuoted,
      fastSingle
    });
  }
  return {
    tables,
    strings,
    stringsLower,
    masks,
    patCode,
    rules,
    modes,
    embeds: spec.embeds ?? [],
    startMode: spec.startMode ?? 0
  };
}
export function buildVMGrammar(spec) {
  const cm = compileVM(spec);
  return new Grammar(spec.name, (src, e) => scanVM(src, cm, e), ...spec.aliases ?? []);
}
