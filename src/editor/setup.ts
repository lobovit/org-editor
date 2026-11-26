import { Compartment, EditorState } from '@codemirror/state';
import {
  EditorView,
  crosshairCursor,
  drawSelection,
  dropCursor,
  highlightActiveLine,
  highlightActiveLineGutter,
  keymap,
  lineNumbers,
  rectangularSelection,
} from '@codemirror/view';
import { defaultKeymap, history, historyKeymap, indentWithTab } from '@codemirror/commands';
import { highlightSelectionMatches, searchKeymap } from '@codemirror/search';
import { bracketMatching, indentOnInput, syntaxHighlighting } from '@codemirror/language';
import { orgHighlightStyle, orgLanguage } from './orgLanguage';
import { orgCommands } from './commands';

const orgTheme = EditorView.theme(
  {
    '&': {
      height: '100%',
      backgroundColor: 'var(--editor-bg)',
      color: 'var(--editor-fg)',
    },
    '.cm-scroller': {
      fontFamily: 'var(--font-org)',
      fontSize: 'var(--editor-font-size)',
      lineHeight: '1.7',
      overflow: 'auto',
    },
    '.cm-content': {
      caretColor: 'var(--accent)',
      padding: '22px 26px 40vh 26px',
    },
    '.cm-line': {
      padding: '0',
    },
    '&.cm-focused': {
      outline: 'none',
    },
    '.cm-cursor, .cm-dropCursor': {
      borderLeftColor: 'var(--accent)',
      borderLeftWidth: '2px',
    },
    '.cm-selectionBackground, &.cm-focused .cm-selectionBackground, ::selection': {
      backgroundColor: 'var(--selection)',
    },
    '.cm-activeLine': {
      backgroundColor: 'var(--active-line)',
    },
    '.cm-gutters': {
      backgroundColor: 'var(--editor-bg)',
      color: 'var(--muted)',
      border: 'none',
    },
    '.cm-activeLineGutter': {
      backgroundColor: 'var(--active-line)',
      color: 'var(--editor-fg)',
    },
    '.cm-foldPlaceholder': {
      backgroundColor: 'transparent',
      border: 'none',
      color: 'var(--muted)',
    },
    '.cm-searchMatch': {
      backgroundColor: 'var(--search-match)',
    },
    '.cm-searchMatch.cm-searchMatch-selected': {
      backgroundColor: 'var(--search-match-selected)',
    },
    '.cm-panels': {
      backgroundColor: 'var(--panel-bg)',
      color: 'var(--editor-fg)',
    },
    '.cm-panels input': {
      backgroundColor: 'var(--editor-bg)',
      color: 'var(--editor-fg)',
      border: '1px solid var(--border)',
    },
  },
  { dark: false },
);

const focusModeTheme = EditorView.theme({
  '.cm-line': {
    opacity: '0.4',
    transition: 'opacity 120ms ease',
  },
  '.cm-activeLine': {
    opacity: '1',
  },
});

const lineNumbersCompartment = new Compartment();
const focusModeCompartment = new Compartment();
const wordWrapCompartment = new Compartment();
const ariaLabelCompartment = new Compartment();

export interface CursorInfo {
  line: number;
  column: number;
  selectionLength: number;
  lines: number;
  chars: number;
}

export interface EditorHandle {
  view: EditorView;
  setLineNumbers(enabled: boolean): void;
  setFocusMode(enabled: boolean): void;
  setWordWrap(enabled: boolean): void;
  setAriaLabel(label: string): void;
}

export interface CreateEditorOptions {
  parent: HTMLElement;
  doc: string;
  lineNumbers: boolean;
  focusMode: boolean;
  wordWrap: boolean;
  ariaLabel: string;
  onChange: (value: string) => void;
  onCursor: (info: CursorInfo) => void;
}

function cursorInfo(view: EditorView): CursorInfo {
  const { state } = view;
  const sel = state.selection.main;
  const line = state.doc.lineAt(sel.head);
  return {
    line: line.number,
    column: sel.head - line.from + 1,
    selectionLength: Math.abs(sel.to - sel.from),
    lines: state.doc.lines,
    chars: state.doc.length,
  };
}

export function createEditor(options: CreateEditorOptions): EditorHandle {
  const { parent, doc, onChange, onCursor } = options;

  const state = EditorState.create({
    doc,
    extensions: [
      lineNumbersCompartment.of(options.lineNumbers ? lineNumbers() : []),
      wordWrapCompartment.of(options.wordWrap ? EditorView.lineWrapping : []),
      focusModeCompartment.of(options.focusMode ? focusModeTheme : []),
      ariaLabelCompartment.of(
        EditorView.contentAttributes.of({ 'aria-label': options.ariaLabel }),
      ),
      history(),
      drawSelection(),
      dropCursor(),
      rectangularSelection(),
      crosshairCursor(),
      highlightActiveLine(),
      highlightActiveLineGutter(),
      highlightSelectionMatches(),
      indentOnInput(),
      bracketMatching(),
      EditorState.tabSize.of(4),
      keymap.of([
        {
          key: 'Mod-b',
          run: (view) => {
            orgCommands.bold(view);
            return true;
          },
        },
        {
          key: 'Mod-i',
          run: (view) => {
            orgCommands.italic(view);
            return true;
          },
        },
        {
          key: 'Mod-k',
          run: (view) => {
            orgCommands.link(view);
            return true;
          },
        },
        indentWithTab,
        ...defaultKeymap,
        ...historyKeymap,
        ...searchKeymap,
      ]),
      orgLanguage,
      syntaxHighlighting(orgHighlightStyle),
      orgTheme,
      EditorView.updateListener.of((update) => {
        if (update.docChanged) {
          onChange(update.state.doc.toString());
        }
        if (update.selectionSet || update.docChanged) {
          onCursor(cursorInfo(update.view));
        }
      }),
    ],
  });

  const view = new EditorView({ state, parent });
  onCursor(cursorInfo(view));

  return {
    view,
    setLineNumbers(enabled: boolean): void {
      view.dispatch({
        effects: lineNumbersCompartment.reconfigure(enabled ? lineNumbers() : []),
      });
    },
    setFocusMode(enabled: boolean): void {
      view.dispatch({
        effects: focusModeCompartment.reconfigure(enabled ? focusModeTheme : []),
      });
    },
    setWordWrap(enabled: boolean): void {
      view.dispatch({
        effects: wordWrapCompartment.reconfigure(enabled ? EditorView.lineWrapping : []),
      });
    },
    setAriaLabel(label: string): void {
      view.dispatch({
        effects: ariaLabelCompartment.reconfigure(
          EditorView.contentAttributes.of({ 'aria-label': label }),
        ),
      });
    },
  };
}
