// limn nshm demo: two Editors colored by limn (this app links no Rust: the TSX engine).
import { mount, signal, Text, View } from "nsh";
import { Editor } from "nsh/base";
import { limnEngine, useLimnDecorations, useLimnEditor } from "../../tsx/editor";
import { GO, RUST, TS } from "./sample";

export function Demo() {
  const rust = signal(RUST);
  const ts = signal(TS);
  const engine = signal("deciding…");
  limnEngine().then((e) => engine.set(e));
  const rustDecorations = useLimnDecorations(rust, "rs");
  const tsDecorations = useLimnDecorations(ts, "ts");
  // The recommended way: the engine picks Rust's own Editor highlighter or decorations.
  const go = signal(GO);
  const goEditor = useLimnEditor(go, "go");
  return (
    <View class="flex-1 gap-3 bg-background p-4">
      <Text class="text-lg font-semibold text-foreground">limn nshm demo</Text>
      <Text class="text-sm text-muted-foreground">{`engine: ${engine()} · limn-hl 0.3.1`}</Text>
      <Editor class="h-80" value={rust()} onChange={({ value }) => rust.set(value)} highlighting={false} decorations={rustDecorations()} />
      <Editor class="h-36" value={ts()} onChange={({ value }) => ts.set(value)} highlighting={false} decorations={tsDecorations()} />
      <Editor class="h-28" value={go()} onChange={({ value }) => go.set(value)} language={goEditor().language} highlighting={goEditor().highlighting} decorations={goEditor().decorations} />
    </View>
  );
}

mount(() => <Demo />);
