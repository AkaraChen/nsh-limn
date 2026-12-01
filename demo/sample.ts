export const RUST = `// limn colors this through nsh-limn
use std::collections::HashMap;

/// Counts words, case-insensitively.
fn count(text: &str) -> HashMap<String, usize> {
    let mut seen = HashMap::new();
    for word in text.split_whitespace() {
        *seen.entry(word.to_lowercase()).or_insert(0) += 1;
    }
    seen
}

fn main() {
    let n = count("The the THE quick fox");
    println!("{} distinct, r#\\"raw\\"# = {}", n.len(), 0x2a);
}
`;

export const TS = `interface User { readonly id: string; age?: number }
const users: User[] = [{ id: \`u-\${1}\`, age: 42 }];
export function adults(list = users) {
  return list.filter((u) => (u.age ?? 0) >= 18); /* block */
}
`;

export const GO = `package main // via useLimnEditor
import "fmt"
type Point struct { X, Y int; Label string \`json:"label"\` }
func (p *Point) Norm() float64 { return float64(p.X*p.X + p.Y*p.Y) }
func main() { s := \`raw\`; fmt.Println(s, 42, nil, true, []int{1, 2}, Point{X: 1}.Norm()) }
`;
