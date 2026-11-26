import { readFile } from 'node:fs/promises';
import { expect, test } from '@playwright/test';
import { cvOrg } from './fixtures/cv';
import { diagramOrg } from './fixtures/diagram';
import { STORAGE_KEY, gotoApp, seed, setEditorContent } from './helpers';

test.describe('org-editor', () => {
  test('renders Org syntax in the live preview', async ({ page }) => {
    await seed(page, {
      content: `* Hello world

Some *bold* and /italic/ text with a [[https://example.com][link]].

- [X] done
- [ ] pending

| A | B |
|---+---|
| 1 | 2 |
`,
    });
    await gotoApp(page);

    const preview = page.getByTestId('preview');
    await expect(preview.getByRole('heading', { name: 'Hello world' })).toBeVisible();
    await expect(preview.locator('strong')).toHaveText('bold');
    await expect(preview.locator('em')).toHaveText('italic');
    await expect(preview.locator('a').first()).toHaveAttribute('href', 'https://example.com');
    await expect(preview.locator('li.checked')).toHaveCount(1);
    await expect(preview.locator('li.unchecked')).toHaveCount(1);
    await expect(preview.locator('table')).toBeVisible();
    await expect(page.getByTestId('status-tasks')).toContainText('1/2');
  });

  test('renders a moderncv resume as a styled HTML CV', async ({ page }) => {
    await seed(page, { name: 'CV.org', content: cvOrg });
    await gotoApp(page);

    const cv = page.getByTestId('preview').locator('.cv');
    await expect(cv).toBeVisible();
    await expect(cv.locator('.cv__name')).toHaveText('Vitor Lobo');
    await expect(cv.locator('.cv__contact')).toContainText('+55 (35) 99102-3511');
    await expect(cv.locator('.cv__contact')).toContainText('lobocode@gmail.com');
    await expect(
      cv.locator('.cv__contact a[href="https://www.linkedin.com/in/vitor-lobo-"]'),
    ).toBeVisible();
    await expect(cv.locator('.cv__section-title')).toHaveText([
      'Summary',
      'Experience',
      'Education',
      'Skills',
      'Languages',
      'Achievements',
    ]);
    await expect(cv.locator('.cv__entry-date').first()).toHaveText('Mar 2022 – Present');
    await expect(cv.locator('.cv__entry-date').nth(3)).toHaveText('Jan 2017 – Dec 2019');
    await expect(cv.locator('.cv__entry-org').first()).toHaveText('ITAÚ UNIBANCO');
    await expect(cv.locator('.cv__entry-role').first()).toContainText('Software Engineer');
  });

  test('creates documents from the example library', async ({ page }) => {
    await seed(page);
    await gotoApp(page);

    await page.getByTestId('toggle-sidebar').click();
    await page.getByTestId('tab-examples').click();
    await expect(page.locator('[data-testid^="example-"]')).toHaveCount(12);

    await page.getByTestId('example-tables').click();
    await expect(page.getByTestId('status-file')).toHaveText('Tables example.org');

    const preview = page.getByTestId('preview');
    await expect(preview.getByRole('heading', { name: 'Basic table' })).toBeVisible();
    await expect(preview.locator('table').first()).toBeVisible();

    await page.getByTestId('example-book').click();
    await expect(page.getByTestId('status-file')).toHaveText('Book manuscript.org');
    await expect(
      preview.getByRole('heading', { name: /^Part I — The Coast$/ }),
    ).toBeVisible();
    await expect(preview.locator('nav')).toBeVisible();
    await expect(preview.locator('.footnotes')).toBeVisible();

    await page.getByTestId('example-diagrams').click();
    await expect(page.getByTestId('status-file')).toHaveText('Diagrams.org');
    const diagram = preview.locator('.diagram svg').first();
    await expect(diagram).toBeVisible({ timeout: 15_000 });
    await expect(diagram).not.toHaveAttribute('aria-roledescription', 'error');
    await expect(preview.locator('.diagram--error')).toHaveCount(0);
    await expect(preview.locator('.diagram svg .error-text')).toHaveCount(0);

    await page.getByTestId('example-cv').click();
    await expect(page.getByTestId('status-file')).toHaveText('Resume example.org');
    await expect(preview.locator('.cv__name')).toHaveText('Jordan Avery');
  });

  test('updates the preview while typing', async ({ page }) => {
    await seed(page, { content: '* Start\n' });
    await gotoApp(page);

    await setEditorContent(page, '* Changed heading\n\nNew *bold* text');

    const preview = page.getByTestId('preview');
    await expect(preview.getByRole('heading', { name: 'Changed heading' })).toBeVisible();
    await expect(preview.locator('strong')).toHaveText('bold');
  });

  test('toolbar inserts Org formatting', async ({ page }) => {
    await seed(page, { content: '* Title\n\n' });
    await gotoApp(page);

    const editor = page.getByTestId('editor').locator('.cm-content');
    await editor.click();
    await page.keyboard.press('Control+End');
    await page.getByTestId('tool-bold').click();

    await expect(page.getByTestId('preview').locator('strong')).toHaveText('bold text');
  });

  test('switches the UI language between English and Portuguese', async ({ page }) => {
    await seed(page, { language: 'en' });
    await gotoApp(page);

    await page.getByTestId('toggle-explorer').click();
    await expect(page.getByTestId('explorer-title')).toHaveText('Files');

    await page.getByTestId('toggle-sidebar').click();
    await page.getByTestId('lang-pt').click();
    await expect(page.getByTestId('explorer-title')).toHaveText('Arquivos');
    await expect(page.locator('html')).toHaveAttribute('lang', 'pt-BR');
    await expect(page.getByTestId('explorer')).toContainText('Novo arquivo');

    await page.getByTestId('lang-en').click();
    await expect(page.getByTestId('explorer-title')).toHaveText('Files');
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  });

  test('migrates the old welcome sample branding', async ({ page }) => {
    await seed(page, {
      name: 'Welcome.org',
      content:
        '#+TITLE: Welcome to OrgEdit\n#+AUTHOR: OrgEdit\n\n* Intro\nOrgEdit is an editor.\n',
    });
    await gotoApp(page);

    const preview = page.getByTestId('preview');
    await expect(preview).toContainText('org-editor');
    await expect(preview).not.toContainText('OrgEdit');
    await expect(page.getByTestId('file-title')).toHaveValue('Welcome.org');
  });

  test('migrates the old Portuguese welcome sample branding', async ({ page }) => {
    await seed(page, {
      name: 'Bem-vindo.org',
      content:
        '#+TITLE: Bem-vindo ao OrgEdit\n#+AUTHOR: OrgEdit\n\n* Intro\nOrgEdit é um editor.\n',
    });
    await gotoApp(page);

    const preview = page.getByTestId('preview');
    await expect(preview).toContainText('org-editor');
    await expect(preview).not.toContainText('OrgEdit');
    await expect(page.getByTestId('file-title')).toHaveValue('Bem-vindo.org');
  });

  test('applies and persists accessibility settings', async ({ page }) => {
    await seed(page);
    await gotoApp(page);
    await page.getByTestId('toggle-sidebar').click();

    const html = page.locator('html');
    await page.getByTestId('toggle-row-highContrast').click();
    await expect(html).toHaveAttribute('data-contrast', 'high');

    await page.getByTestId('toggle-row-reduceMotion').click();
    await expect(html).toHaveAttribute('data-reduce-motion', 'true');

    await page.getByTestId('toggle-row-underlineLinks').click();
    await expect(html).toHaveAttribute('data-underline-links', 'true');

    await page.getByTestId('toggle-row-comfortableSpacing').click();
    await expect(html).toHaveAttribute('data-spacing', 'comfortable');

    await page.waitForTimeout(400);
    await page.reload();
    await expect(page.getByTestId('preview')).toBeVisible();
    await expect(page.locator('html')).toHaveAttribute('data-contrast', 'high');
    await expect(page.locator('html')).toHaveAttribute('data-reduce-motion', 'true');
    await expect(page.locator('html')).toHaveAttribute('data-underline-links', 'true');
    await expect(page.locator('html')).toHaveAttribute('data-spacing', 'comfortable');
  });

  test('supports keyboard navigation in sidebar tabs and files', async ({ page }) => {
    await seed(page);
    await gotoApp(page);

    await page.getByTestId('toggle-sidebar').click();
    await page.getByTestId('tab-settings').focus();
    await page.keyboard.press('ArrowRight');
    await expect(page.getByTestId('tab-examples')).toHaveAttribute('aria-selected', 'true');
    await page.keyboard.press('ArrowRight');
    await expect(page.getByTestId('tab-document')).toHaveAttribute('aria-selected', 'true');

    await page.getByTestId('toggle-explorer').click();
    await page.getByTestId('new-file').click();
    const fileButtons = page.locator('.file-row__main');
    await expect(fileButtons).toHaveCount(2);
    await fileButtons.nth(1).focus();
    await page.keyboard.press('Enter');
    await expect(page.getByTestId('status-file')).toHaveText('Test.org');
  });

  test('creates and renames a file', async ({ page }) => {
    await seed(page);
    await gotoApp(page);

    await page.getByTestId('toggle-explorer').click();
    await expect(page.getByTestId('file-row')).toHaveCount(1);

    await page.getByTestId('new-file').click();
    await expect(page.getByTestId('file-row')).toHaveCount(2);
    await expect(page.getByTestId('file-title')).toHaveValue('Untitled.org');

    const title = page.getByTestId('file-title');
    await title.fill('Notes.org');
    await title.press('Enter');
    await expect(page.getByTestId('status-file')).toHaveText('Notes.org');
  });

  test('exports .org and HTML files', async ({ page }) => {
    await seed(page, { name: 'Test.org', content: '* Export\n' });
    await gotoApp(page);

    await page.getByTestId('toggle-sidebar').click();

    const [orgDownload] = await Promise.all([
      page.waitForEvent('download'),
      page.getByTestId('export-org').click(),
    ]);
    expect(orgDownload.suggestedFilename()).toBe('Test.org');

    const [htmlDownload] = await Promise.all([
      page.waitForEvent('download'),
      page.getByTestId('export-html').click(),
    ]);
    expect(htmlDownload.suggestedFilename()).toBe('Test.html');
  });

  test('prepares a standalone PDF print document', async ({ page }) => {
    await page.addInitScript(() => {
      window.print = () => {
        (window as unknown as { __orgeditPrinted?: boolean }).__orgeditPrinted = true;
      };
    });
    await seed(page, { name: 'CV.org', content: cvOrg });
    await gotoApp(page);

    await page.getByTestId('toggle-sidebar').click();
    await page.getByTestId('export-pdf').click();

    await expect
      .poll(async () => {
        const frame = page.frames().find((f) => f !== page.mainFrame());
        if (!frame) {
          return false;
        }
        try {
          return (await frame.locator('.cv__name').count()) > 0;
        } catch {
          return false;
        }
      })
      .toBe(true);

    const frame = page.frames().find((f) => f !== page.mainFrame());
    expect(frame).toBeTruthy();
    await expect(frame!.locator('.cv__name')).toHaveText('Vitor Lobo');
    await expect(frame!.locator('main.page--cv')).toHaveCount(1);
  });

  test('prints the current document', async ({ page }) => {
    await page.addInitScript(() => {
      window.print = () => {
        (window as unknown as { __orgeditPrinted?: boolean }).__orgeditPrinted = true;
      };
    });
    await seed(page, { content: '* Print me\n' });
    await gotoApp(page);

    await page.getByTestId('print-document').click();

    await expect
      .poll(async () => {
        const frame = page.frames().find((f) => f !== page.mainFrame());
        if (!frame) {
          return false;
        }
        try {
          return (await frame.getByRole('heading', { name: 'Print me' }).count()) > 0;
        } catch {
          return false;
        }
      })
      .toBe(true);
  });

  test('opens and closes the About dialog', async ({ page }) => {
    await seed(page);
    await gotoApp(page);

    await page.getByTestId('about-open').click();
    const modal = page.getByTestId('about-modal');
    await expect(modal).toBeVisible();
    await expect(modal).toContainText('org-editor');
    await expect(modal).toContainText('Version');
    await expect(modal).toContainText('GNU GPLv3');
    await expect(modal).toContainText('github.com/lobovit/org-editor');

    await page.getByTestId('about-close').click();
    await expect(modal).toBeHidden();
  });

  test('renders Mermaid diagrams in preview and HTML export', async ({ page }) => {
    await seed(page, { name: 'Diagram.org', content: diagramOrg });
    await gotoApp(page);

    const preview = page.getByTestId('preview');
    const diagram = preview.locator('.diagram svg').first();
    await expect(diagram).toBeVisible({ timeout: 15_000 });
    await expect(diagram).not.toHaveAttribute('aria-roledescription', 'error');
    await expect(preview.locator('.diagram--error')).toHaveCount(0);

    await page.getByTestId('toggle-sidebar').click();
    const [download] = await Promise.all([
      page.waitForEvent('download'),
      page.getByTestId('export-html').click(),
    ]);
    const path = await download.path();
    expect(path).toBeTruthy();
    const html = await readFile(path as string, 'utf8');
    expect(html).toContain('<svg');
    expect(html).toContain('class="diagram');
    expect(html).not.toContain('Syntax error in text');
    expect(html).not.toContain('aria-roledescription="error"');
  });

  test('escapes raw blocks exactly once', async ({ page }) => {
    await seed(page, {
      content:
        '#+BEGIN_SRC html\n<div>x</div>\n#+END_SRC\n\n#+BEGIN_EXAMPLE\na < b\n#+END_EXAMPLE\n',
    });
    await gotoApp(page);

    const preview = page.getByTestId('preview');
    await expect(preview.locator('.src code')).toContainText('<div>x</div>');
    await expect(preview.locator('pre.example')).toContainText('a < b');
    await expect(preview.locator('.src code')).not.toContainText('&lt;');
  });

  test('persists the document across reloads', async ({ page }) => {
    await seed(page, { content: '* Persist me\n' });
    await gotoApp(page);

    await setEditorContent(page, '* Persisted heading\n');

    await expect
      .poll(async () => page.evaluate((key) => localStorage.getItem(key), STORAGE_KEY))
      .toContain('Persisted heading');

    await page.reload();
    await expect(
      page.getByTestId('preview').getByRole('heading', { name: 'Persisted heading' }),
    ).toBeVisible();
  });

  test('stays responsive with an unterminated source block', async ({ page }) => {
    await seed(page, { content: '#+BEGIN_SRC js\nconst x = 1;\n' });
    await gotoApp(page);

    await expect(page.getByTestId('preview')).toBeVisible();

    await page.getByTestId('toggle-theme').click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  });

  test('lists headings in the document panel', async ({ page }) => {
    await seed(page, { content: '* One\n** Two\n*** Three\n' });
    await gotoApp(page);

    await page.getByTestId('toggle-sidebar').click();
    await page.getByTestId('tab-document').click();

    await expect(page.getByTestId('toc-item')).toHaveCount(3);
    await expect(page.getByTestId('toc-item').first()).toContainText('One');
  });

  test('stays usable on a narrow screen', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await seed(page);
    await gotoApp(page);

    await expect(page.getByTestId('toolbar')).toBeVisible();
    await expect(page.getByTestId('preview')).toBeVisible();

    await page.getByTestId('toggle-preview').click();
    await expect(page.getByTestId('preview-scroll')).toBeHidden();

    await page.getByTestId('toggle-explorer').click();
    await expect(page.getByTestId('explorer')).toBeVisible();

    await page.getByTestId('toggle-sidebar').click();
    await expect(page.getByTestId('sidebar')).toBeVisible();
    await expect(page.getByTestId('about-open')).toBeHidden();

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    );
    expect(overflow).toBeLessThanOrEqual(1);
  });

  test('shows Org-mode references in Help', async ({ page }) => {
    await seed(page);
    await gotoApp(page);

    await page.getByTestId('toggle-sidebar').click();
    await page.getByTestId('tab-help').click();
    const sidebar = page.getByTestId('sidebar');

    await expect(sidebar.getByRole('link', { name: 'Org mode website' })).toHaveAttribute(
      'href',
      'https://orgmode.org/',
    );
    await expect(sidebar.getByRole('link', { name: 'Org mode manual' })).toHaveAttribute(
      'href',
      'https://orgmode.org/manual/',
    );
    await expect(sidebar.getByRole('link', { name: 'Org syntax reference' })).toHaveAttribute(
      'href',
      'https://orgmode.org/worg/dev/org-syntax.html',
    );
    await expect(sidebar.getByRole('link', { name: 'Org mode quickstart' })).toHaveAttribute(
      'href',
      'https://orgmode.org/quickstart.html',
    );
  });

  test('exposes installable PWA assets', async ({ page }) => {
    await seed(page);
    await gotoApp(page);

    const href = await page.locator('link[rel="manifest"]').getAttribute('href');
    if (!href) {
      throw new Error('The document does not link a web manifest.');
    }
    const manifestUrl = new URL(href, page.url()).href;
    const response = await page.request.get(manifestUrl);
    expect(response.ok()).toBe(true);

    type WebManifest = { name?: string; icons?: Array<{ src: string }> };
    const manifest = (await response.json()) as WebManifest;
    expect(manifest.name).toBe('org-editor');
    expect(manifest.icons?.length ?? 0).toBeGreaterThanOrEqual(2);

    for (const icon of manifest.icons ?? []) {
      const iconResponse = await page.request.get(new URL(icon.src, manifestUrl).href);
      expect(iconResponse.ok()).toBe(true);
    }

    const serviceWorker = await page.request.get(new URL('sw.js', manifestUrl).href);
    expect(serviceWorker.ok()).toBe(true);
    expect(await serviceWorker.text()).toContain('org-editor-v1');
  });
});
