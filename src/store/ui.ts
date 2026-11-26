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
});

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
