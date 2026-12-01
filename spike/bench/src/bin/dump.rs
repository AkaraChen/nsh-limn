//! Parity dump: for each `<dir>/<name>.<lang>`, writes `<name>.<lang>.rust` with
//! one `start end kind` line per token, offsets in UTF-16 code units (as the
//! TS package reports them), for `parity.mjs` to compare against npm limn-hl.
fn main() {
    let reg = limn::lang::all();
    let dir = std::env::args().nth(1).unwrap();
    for entry in std::fs::read_dir(&dir).unwrap() {
        let path = entry.unwrap().path();
        let name = path.to_string_lossy().into_owned();
        if name.ends_with(".rust") || name.ends_with(".ts-out") {
            continue;
        }
        let src = std::fs::read_to_string(&path).unwrap();
        let lang = name.rsplit('.').next().unwrap();
        // byte offset -> UTF-16 offset
        let mut u16_at = vec![0u32; src.len() + 1];
        let mut u = 0u32;
        for (i, ch) in src.char_indices() {
            for k in 0..ch.len_utf8() {
                u16_at[i + k] = u;
            }
            u += ch.len_utf16() as u32;
        }
        u16_at[src.len()] = u;
        let mut out = String::new();
        for t in limn::tokenize(&src, reg.lookup(lang), Some(reg)) {
            out += &format!("{} {} {}\n", u16_at[t.start as usize], u16_at[t.end as usize], t.kind as u8);
        }
        std::fs::write(format!("{name}.rust"), out).unwrap();
    }
}
