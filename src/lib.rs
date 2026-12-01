#![cfg(feature = "nsh")]
//! limn for Native Shell: limn-hl's tokens as Editor tokens (Rust) and as
//! `Limn.tokenize` (TSX). Thin: tokenizing, languages and line splitting are
//! limn-hl's; this crate maps 17 kinds onto the Editor's 8 and wires it in.
use std::ops::Range;

use limn::{TokenKind as K, lang, split_lines, tokenize};
use nsh_base::editor::{EditorHighlighter, EditorText, EditorTextEdit, EditorToken as E, EditorTokens, register_highlighter};
use nsh_core::prelude::*;

/// The Editor token a limn kind is colored as (the Editor has 8; `None` stays plain).
pub fn editor_token(kind: K) -> Option<E> {
    Some(match kind {
        K::Keyword => E::Keyword,
        K::Type => E::Built,
        K::Constant | K::Number => E::Number,
        K::String | K::Escape => E::String,
        K::Comment => E::Comment,
        K::Func | K::Section => E::Title,
        K::Property | K::Variable => E::Attr,
        K::Deleted | K::Error => E::Deletion,
        K::Plain | K::Operator | K::Punctuation | K::Inserted => return None,
    })
}

/// Each line's tokens, as byte ranges within the line.
pub fn line_tokens(text: &str, language: &str) -> Vec<Vec<(Range<usize>, E)>> {
    let reg = lang::all();
    let tokens = tokenize(text, reg.lookup(language), Some(reg));
    let mut start = 0;
    let mut lines = split_lines(text, &tokens).into_iter();
    text.split('\n').map(|line| {
        let row = lines.next().unwrap_or_default().into_iter().filter_map(|t| {
            Some((t.start as usize - start..t.end as usize - start, editor_token(t.kind)?))
        });
        let row = row.collect();
        start += line.len() + 1;
        row
    }).collect()
}

/// The Editor highlighter: the whole text again after each edit (0.65 ms for
/// 5000 lines, measured), then the lines from the edit on up to the view.
pub struct LimnHighlighter { language: String, lines: Option<Vec<Vec<(Range<usize>, E)>>>, frontier: usize }

impl EditorHighlighter for LimnHighlighter {
    fn edited(&mut self, edit: &EditorTextEdit) {
        self.lines = None;
        self.frontier = self.frontier.min(edit.first_line);
    }
    fn highlight(&mut self, text: &EditorText, last_line: usize, _: std::time::Duration, out: &mut EditorTokens) -> bool {
        let lines = self.lines.get_or_insert_with(|| line_tokens(&text.rope().to_string(), &self.language));
        let last = last_line.min(lines.len().saturating_sub(1));
        for (n, line) in lines.iter().enumerate().take(last + 1).skip(self.frontier) {
            out.line(n, line.iter().cloned());
        }
        self.frontier = self.frontier.max(last + 1);
        true
    }
    fn frontier(&self) -> usize { self.frontier }
}

/// A limn token for TSX: offsets in UTF-16 code units and `kind` as limn's
/// `TokenKind` number, exactly what npm `limn-hl`'s `tokenize` returns.
#[derive(Debug, Clone, PartialEq, JsObject)]
pub struct LimnToken { pub start: u32, pub end: u32, pub kind: u32 }

/// limn, from TSX.
#[module]
pub struct Limn;

#[module]
impl Limn {
    /// Tokens of `code` in `language` (a limn name or alias), as npm limn-hl gives them.
    pub fn tokenize(code: String, language: String) -> Vec<LimnToken> {
        let reg = lang::all();
        let mut utf16 = vec![0u32; code.len() + 1];
        let mut at = 0;
        for (i, c) in code.char_indices() {
            utf16[i..i + c.len_utf8()].fill(at);
            at += c.len_utf16() as u32;
        }
        utf16[code.len()] = at;
        tokenize(&code, reg.lookup(&language), Some(reg)).iter()
            .map(|t| LimnToken { start: utf16[t.start as usize], end: utf16[t.end as usize], kind: t.kind as u32 })
            .collect()
    }
    /// Makes limn the Editor's highlighter of `languages` (names the Editor knows), in Rust.
    pub async fn install(languages: Vec<String>) {
        for language in languages {
            let name = language.clone();
            register_highlighter(&language, move || Box::new(LimnHighlighter { language: name.clone(), lines: None, frontier: 0 }));
        }
    }
    /// limn's language names.
    pub fn languages() -> Vec<String> { lang::names().into_iter().map(str::to_owned).collect() }
}

#[native_module("nsh-limn")]
fn native(registry: &mut Registry) {
    registry.module::<Limn>();
}
