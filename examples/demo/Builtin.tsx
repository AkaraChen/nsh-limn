// The same Go code with the Editor's built-in highlighting (limn not installed): the control for App.test.tsx.
import { mount, View } from "nsh";
import { Editor } from "nsh/base";
import { GO } from "./sample";
mount(() => <View class="flex-1 p-4"><Editor class="h-28" value={GO} language="go" /></View>);
