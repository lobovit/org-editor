import { EditorSelection } from '@codemirror/state';
import type { EditorView } from '@codemirror/view';
import { redo, undo } from '@codemirror/commands';
import { activeEditor } from './activeEditor';

function resolve(view?: EditorView): EditorView | null {
  return view ?? activeEditor.get();
}

function wrapSelection(
  view: EditorView | undefined,
  before: string,
  after: string,
  placeholder: string,
): void {
  const v = resolve(view);
  if (!v) {
    return;
  }
  const { state } = v;
  const sel = state.selection.main;
  const selected = state.sliceDoc(sel.from, sel.to);
  const text = selected || placeholder;
  const insert = `${before}${text}${after}`;
  v.dispatch({
    changes: { from: sel.from, to: sel.to, insert },
    selection: EditorSelection.single(
      sel.from + before.length,
      sel.from + before.length + text.length,
    ),
    scrollIntoView: true,
  });
  v.focus();
}

function eachSelectedLine(view: EditorView | undefined, fn: (line: string, index: number) => string): void {
  const v = resolve(view);
  if (!v) {
    return;
  }
  const { state } = v;
  const sel = state.selection.main;
  const first = state.doc.lineAt(sel.from).number;
  const last = state.doc.lineAt(sel.to).number;
  const changes: { from: number; to: number; insert: string }[] = [];
  for (let n = first; n <= last; n += 1) {
    const line = state.doc.line(n);
    const next = fn(line.text, n - first);
    if (next !== line.text) {
      changes.push({ from: line.from, to: line.to, insert: next });
    }
  }
  if (changes.length > 0) {
    v.dispatch({ changes });
  }
  v.focus();
}

function togglePrefix(view: EditorView | undefined, prefix: (index: number) => string): void {
  const v = resolve(view);
  if (!v) {
    return;
  }
  const { state } = v;
  const sel = state.selection.main;
  const first = state.doc.lineAt(sel.from).number;
  const last = state.doc.lineAt(sel.to).number;
  const lines: string[] = [];
  for (let n = first; n <= last; n += 1) {
    lines.push(state.doc.line(n).text);
  }
  const allPrefixed = lines.every((line) => line.trim() !== '' && /^(\s*)([-+]|\d+[.)]|\*)\s/.test(line));
  eachSelectedLine(view, (line, index) => {
    const stripped = line.replace(/^(\s*)([-+]|\d+[.)]|\*)\s+/, '$1');
    if (allPrefixed) {
      return stripped;
    }
    return prefix(index) + stripped;
  });
}

function insertSnippet(view: EditorView | undefined, snippet: string, selectOffset?: [number, number]): void {
  const v = resolve(view);
  if (!v) {
    return;
  }
  const { state } = v;
  const sel = state.selection.main;
  const beforeChar = sel.from > 0 ? state.sliceDoc(sel.from - 1, sel.from) : '\n';
  const afterChar = sel.to < state.doc.length ? state.sliceDoc(sel.to, sel.to + 1) : '\n';
  const prefix = beforeChar === '\n' ? '' : '\n';
  const suffix = afterChar === '\n' ? '' : '\n';
  const insert = `${prefix}${snippet}${suffix}`;
  const anchor = sel.from + prefix.length;
  const selection = selectOffset
    ? EditorSelection.single(anchor + selectOffset[0], anchor + selectOffset[1])
    : EditorSelection.cursor(anchor + insert.length - prefix.length - (suffix ? 1 : 0));
  v.dispatch({
    changes: { from: sel.from, to: sel.to, insert },
    selection,
    scrollIntoView: true,
  });
  v.focus();
}

function insertBlock(view: EditorView | undefined, begin: string, end: string, placeholder: string): void {
  const v = resolve(view);
  if (!v) {
    return;
  }
  const { state } = v;
  const sel = state.selection.main;
  const selected = state.sliceDoc(sel.from, sel.to) || placeholder;
  const snippet = `${begin}\n${selected}\n${end}`;
  const innerStart = begin.length + 1;
  insertSnippet(view, snippet, [innerStart, innerStart + selected.length]);
}

export const orgCommands = {
  undo(view?: EditorView): void {
    const v = resolve(view);
    if (v) {
      undo(v);
    }
  },
  redo(view?: EditorView): void {
    const v = resolve(view);
    if (v) {
      redo(v);
    }
  },
  bold(view?: EditorView): void {
    wrapSelection(view, '*', '*', 'bold text');
  },
  italic(view?: EditorView): void {
    wrapSelection(view, '/', '/', 'italic text');
  },
  underline(view?: EditorView): void {
    wrapSelection(view, '_', '_', 'underlined text');
  },
  strikethrough(view?: EditorView): void {
    wrapSelection(view, '+', '+', 'strikethrough');
  },
  code(view?: EditorView): void {
    wrapSelection(view, '~', '~', 'code');
  },
  verbatim(view?: EditorView): void {
    wrapSelection(view, '=', '=', 'verbatim');
  },
  heading(view?: EditorView): void {
    const v = resolve(view);
    if (!v) {
      return;
    }
    const line = v.state.doc.lineAt(v.state.selection.main.from);
    const current = /^(\*+)\s/.exec(line.text);
    const level = current ? (current[1].length % 4) + 1 : 1;
    eachSelectedLine(view, (text) => {
      const stripped = text.replace(/^\*+\s+/, '');
      return `${'*'.repeat(level)} ${stripped}`;
    });
  },
  headingLevel(level: number): (view?: EditorView) => void {
    return (view?: EditorView) => {
      eachSelectedLine(view, (text) => {
        const stripped = text.replace(/^\*+\s+/, '');
        return level > 0 ? `${'*'.repeat(level)} ${stripped}` : stripped;
      });
    };
  },
  ulist(view?: EditorView): void {
    togglePrefix(view, () => '- ');
  },
  olist(view?: EditorView): void {
    togglePrefix(view, (index) => `${index + 1}. `);
  },
  clist(view?: EditorView): void {
    togglePrefix(view, () => '- [ ] ');
  },
  quote(view?: EditorView): void {
    const v = resolve(view);
    if (!v) {
      return;
    }
    const sel = v.state.selection.main;
    const selected = v.state.sliceDoc(sel.from, sel.to) || 'Quoted text';
    insertBlock(view, '#+BEGIN_QUOTE', '#+END_QUOTE', selected);
  },
  src(view?: EditorView): void {
    insertBlock(view, '#+BEGIN_SRC text', '#+END_SRC', '');
  },
  example(view?: EditorView): void {
    insertBlock(view, '#+BEGIN_EXAMPLE', '#+END_EXAMPLE', '');
  },
  table(view?: EditorView): void {
    insertSnippet(view, '| Name | Qty |\n|------+-----|\n|      |     |');
  },
  link(view?: EditorView): void {
    const v = resolve(view);
    if (!v) {
      return;
    }
    const { state } = v;
    const sel = state.selection.main;
    const selected = state.sliceDoc(sel.from, sel.to);
    const insert = selected ? `[[https://example.com][${selected}]]` : '[[https://example.com]]';
    const urlStart = sel.from + 2;
    const urlEnd = urlStart + 'https://example.com'.length;
    v.dispatch({
      changes: { from: sel.from, to: sel.to, insert },
      selection: EditorSelection.single(urlStart, urlEnd),
      scrollIntoView: true,
    });
    v.focus();
  },
  image(view?: EditorView): void {
    insertSnippet(view, '[[file:image.png]]', [7, 16]);
  },
  footnote(view?: EditorView): void {
    insertSnippet(view, '[fn::]', [5, 5]);
  },
  horizontalRule(view?: EditorView): void {
    insertSnippet(view, '-----');
  },
  insertRaw(view?: EditorView, text?: string): void {
    if (text) {
      insertSnippet(view, text);
    }
  },
};
