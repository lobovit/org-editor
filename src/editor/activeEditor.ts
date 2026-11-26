import type { EditorView } from '@codemirror/view';

let current: EditorView | null = null;

export const activeEditor = {
  get(): EditorView | null {
    return current;
  },
  set(view: EditorView | null): void {
    current = view;
  },
};
