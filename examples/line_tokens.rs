//! What the native Editor highlighter costs per edit: `line_tokens` (tokenize
//! + split into lines + map to Editor tokens) on the spike's corpus files.
//! `cargo run --release --example line_tokens -- spike/bench/corpus/*`
use std::time::Instant;

fn main() {
    for path in std::env::args().skip(1) {
        let src = std::fs::read_to_string(&path).unwrap();
        let lang = path.rsplit('.').next().unwrap();
        let n = if src.len() > 100_000 { 200 } else { 2000 };
        let mut d: Vec<f64> = (0..n + 3)
            .map(|_| {
                let t = Instant::now();
                std::hint::black_box(nsh_limn::line_tokens(&src, lang));
                t.elapsed().as_secs_f64() * 1e6
            })
            .skip(3)
            .collect();
        d.sort_by(f64::total_cmp);
        println!("{path}: line_tokens median {:.1} µs  p95 {:.1} µs  min {:.1} µs (n={n})", d[n / 2], d[n * 95 / 100], d[0]);
    }
}
