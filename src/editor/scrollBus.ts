export type ScrollTarget = 'editor' | 'preview';

const listeners: Record<ScrollTarget, Set<(ratio: number) => void>> = {
  editor: new Set(),
  preview: new Set(),
};

export function emitScroll(target: ScrollTarget, ratio: number): void {
  listeners[target].forEach((fn) => fn(ratio));
}

export function onScroll(target: ScrollTarget, cb: (ratio: number) => void): () => void {
  listeners[target].add(cb);
  return () => {
    listeners[target].delete(cb);
  };
}
