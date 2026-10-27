/**
 * The CodeMirror editor pane, split out of EditorTabs so the editor bundle
 * (@codemirror/* + @lezer/* + the language packs, ~20% of the workspace chunk)
 * only downloads when a lesson actually opens a code file. EditorTabs renders
 * this through React.lazy; every prop maps 1:1 onto the <CodeMirror> element
 * that used to live inline there, so the editor behaves exactly as before.
 */
import CodeMirror, { EditorView } from "@uiw/react-codemirror";
import { python } from "@codemirror/lang-python";
import { javascript } from "@codemirror/lang-javascript";
import { html } from "@codemirror/lang-html";
import { css } from "@codemirror/lang-css";
import { oneDark } from "@codemirror/theme-one-dark";
import type { EditorTab } from "./EditorTabs";

function langExt(lang: EditorTab["language"]) {
  if (lang === "python") return [python()];
  if (lang === "javascript" || lang === "p5js") return [javascript()];
  if (lang === "html") return [html()];
  if (lang === "css") return [css()];
  return [];
}

export default function CodeEditorPane({
  value,
  language,
  fontSize,
  wrap,
  onChange,
}: {
  value: string;
  language: EditorTab["language"];
  fontSize?: number;
  /** Soft-wrap long lines (a long prompt string stays readable). */
  wrap?: boolean;
  onChange: (v: string) => void;
}) {
  return (
    <CodeMirror
      value={value}
      onChange={onChange}
      extensions={wrap ? [...langExt(language), EditorView.lineWrapping] : langExt(language)}
      theme={oneDark}
      basicSetup={{ lineNumbers: true, foldGutter: true, autocompletion: true }}
      height="100%"
      style={{ height: "100%", fontSize: fontSize ?? 13 }}
    />
  );
}
