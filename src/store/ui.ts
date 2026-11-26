import { reactive } from 'vue';

export const cursor = reactive({
  line: 1,
  column: 1,
  selectionLength: 0,
  lines: 1,
  chars: 0,
});

export const ui = reactive({
  toast: '',
  toastType: 'info' as 'info' | 'success' | 'error',
  aboutOpen: false,
});

let aboutTrigger: HTMLElement | null = null;

export function openAbout(): void {
  aboutTrigger =
    typeof document !== 'undefined' && document.activeElement instanceof HTMLElement
      ? document.activeElement
      : null;
  ui.aboutOpen = true;
}

export function closeAbout(): void {
  ui.aboutOpen = false;
  aboutTrigger?.focus();
  aboutTrigger = null;
}

let toastTimer: ReturnType<typeof setTimeout> | undefined;

export function notify(message: string, type: 'info' | 'success' | 'error' = 'info'): void {
  ui.toast = message;
  ui.toastType = type;
  if (toastTimer) {
    clearTimeout(toastTimer);
  }
  toastTimer = setTimeout(() => {
    ui.toast = '';
  }, 2600);
}
