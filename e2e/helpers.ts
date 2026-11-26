import type { Page } from '@playwright/test';

export const STORAGE_KEY = 'orgedit.workspace.v1';

export interface SeedOptions {
  content?: string;
  name?: string;
  language?: 'en' | 'pt';
  theme?: 'light' | 'dark';
  showExplorer?: boolean;
  showSideBar?: boolean;
  showPreview?: boolean;
}

export function workspaceData(options: SeedOptions = {}): unknown {
  const now = Date.now();
  const file = {
    id: 'test-file',
    name: options.name ?? 'Test.org',
    content: options.content ?? '* Hello\n\nSome *bold* text.\n',
    createdAt: now,
    updatedAt: now,
  };
  return {
    files: [file],
    currentId: file.id,
    settings: {
      theme: options.theme ?? 'light',
      language: options.language ?? 'en',
      showExplorer: options.showExplorer ?? false,
      showSideBar: options.showSideBar ?? false,
      showPreview: options.showPreview ?? true,
      scrollSync: true,
      fontSize: 15,
      lineNumbers: true,
      focusMode: false,
      wordWrap: true,
      highContrast: false,
      reduceMotion: false,
      underlineLinks: false,
      comfortableSpacing: false,
    },
  };
}

export async function seed(page: Page, options: SeedOptions = {}): Promise<void> {
  await page.addInitScript(
    ({ key, value }) => {
      if (!window.sessionStorage.getItem('__orgedit_seeded__')) {
        window.localStorage.setItem(key, JSON.stringify(value));
        window.sessionStorage.setItem('__orgedit_seeded__', '1');
      }
    },
    { key: STORAGE_KEY, value: workspaceData(options) },
  );
}

export async function gotoApp(page: Page): Promise<void> {
  await page.goto('/');
  await page.getByTestId('preview').waitFor();
}

export async function setEditorContent(page: Page, text: string): Promise<void> {
  const editor = page.getByTestId('editor').locator('.cm-content');
  await editor.click();
  await page.keyboard.press('Control+A');
  await page.keyboard.insertText(text);
}
