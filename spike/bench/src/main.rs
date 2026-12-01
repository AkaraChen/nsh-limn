//! Q2 of the spike: what one tokenize costs on 500- and 5000-line files, and
//! what per-line / per-window tokenizing loses against the whole text.
use std::hint::black_box;
use std::time::{Duration, Instant};

use limn::{Token, lang, split_lines, tokenize, tokenize_into};

fn stats(mut d: Vec<Duration>) -> String {
    d.sort();
    let ms = |x: Duration| x.as_secs_f64() * 1e6;
    let p = |q: f64| d[((d.len() - 1) as f64 * q) as usize];
    format!("min {:.1} µs  median {:.1} µs  p95 {:.1} µs  (n={})", ms(d[0]), ms(p(0.5)), ms(p(0.95)), d.len())
}

fn time(iters: usize, mut f: impl FnMut()) -> Vec<Duration> {
    for _ in 0..3 {
        f();
    }
    (0..iters)
        .map(|_| {
            let t = Instant::now();
            f();
            t.elapsed()
        })
        .collect()
}

/// Tokens of each line, relative to the line (what an Editor asks for).
fn per_line(src: &str, toks: &[Token]) -> Vec<Vec<(u32, u32, u8)>> {
    let starts: Vec<u32> = std::iter::once(0).chain(src.match_indices('\n').map(|(i, _)| i as u32 + 1)).collect();
    split_lines(src, toks)
        .into_iter()
        .enumerate()
        .map(|(i, line)| line.iter().map(|t| (t.start - starts[i.min(starts.len() - 1)], t.end - starts[i.min(starts.len() - 1)], t.kind as u8)).collect())
        .collect()
}

fn main() {
    let reg = lang::all();
    let t = Instant::now();
    let g = reg.lookup("rs");
    let cold = tokenize("fn main() {}", g, Some(reg));
    println!("cold first tokenize (grammar decode, rs): {:.3} ms ({} tokens)\n", t.elapsed().as_secs_f64() * 1e3, cold.len());

    for path in std::env::args().skip(1) {
        let src = std::fs::read_to_string(&path).unwrap();
        let lang = path.rsplit('.').next().unwrap();
        let g = reg.lookup(lang);
        let lines: Vec<&str> = src.split('\n').collect();
        let iters = if src.len() > 100_000 { 200 } else { 2000 };
        println!("== {path}: {} lines, {} bytes, lang {lang}", lines.len() - 1, src.len());

        let full = tokenize(&src, g, Some(reg));
        println!("  tokens: {}", full.len());
        println!("  tokenize (new Vec)        {}", stats(time(iters, || {
            black_box(tokenize(black_box(&src), g, Some(reg)));
        })));
        let mut buf = Vec::with_capacity(full.len());
        println!("  tokenize_into (reused)    {}", stats(time(iters, || {
            buf.clear();
            tokenize_into(&mut buf, black_box(&src), g, Some(reg));
            black_box(buf.len());
        })));
        println!("  tokenize + split to lines {}", stats(time(iters, || {
            let toks = tokenize(black_box(&src), g, Some(reg));
            black_box(per_line(&src, &toks));
        })));

        // One line alone (an edit's line), and an 80-line viewport.
        let mid = lines.len() / 2;
        let line = lines[mid];
        println!("  one line alone            {}", stats(time(20_000, || {
            black_box(tokenize(black_box(line), g, Some(reg)));
        })));
        let window = lines[mid..(mid + 80).min(lines.len())].join("\n");
        println!("  80-line window            {}", stats(time(20_000, || {
            black_box(tokenize(black_box(&window), g, Some(reg)));
        })));

        // What is lost: lines whose tokens differ from the whole-text run when
        // (a) every line is tokenized alone, (b) 80-line windows are tokenized alone.
        let truth = per_line(&src, &full);
        let alone: Vec<_> = lines.iter().map(|l| {
            let t = tokenize(l, g, Some(reg));
            per_line(l, &t).into_iter().next().unwrap_or_default()
        }).collect();
        let bad_lines = truth.iter().zip(&alone).filter(|(a, b)| a != b).count();
        let mut bad_win = 0;
        for (w, chunk) in lines.chunks(80).enumerate() {
            let text = chunk.join("\n");
            let got = per_line(&text, &tokenize(&text, g, Some(reg)));
            for (i, l) in got.iter().enumerate() {
                if truth.get(w * 80 + i) != Some(l) {
                    bad_win += 1;
                }
            }
        }
        println!("  lines that differ from whole-text: per-line {bad_lines}/{} ({:.1}%), 80-line windows {bad_win}/{} ({:.1}%)",
            truth.len(), 100.0 * bad_lines as f64 / truth.len() as f64, truth.len(), 100.0 * bad_win as f64 / truth.len() as f64);
        // One keystroke that reaches every later line: `/*` typed at the top.
        let edited = format!("/*{src}");
        let after = per_line(&edited, &tokenize(&edited, g, Some(reg)));
        let changed = truth.iter().zip(&after).skip(1).filter(|(a, b)| a.iter().map(|t| t.2).ne(b.iter().map(|t| t.2))).count();
        println!("  typing `/*` on line 1 recolors {changed}/{} later lines\n", truth.len() - 1);
    }
}
