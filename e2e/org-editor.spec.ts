import { expect, test } from '@playwright/test';
import { cvOrg } from './fixtures/cv';
import { STORAGE_KEY, gotoApp, seed, setEditorContent } from './helpers';

test.describe('OrgEdit', () => {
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
    await expect(page.locator('[data-testid^="example-"]')).toHaveCount(8);

    await page.getByTestId('example-tables').click();
    await expect(page.getByTestId('status-file')).toHaveText('Tables example.org');

    const preview = page.getByTestId('preview');
    await expect(preview.getByRole('heading', { name: 'Basic table' })).toBeVisible();
    await expect(preview.locator('table').first()).toBeVisible();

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

  test('lists headings in the outline panel', async ({ page }) => {
    await seed(page, { content: '* One\n** Two\n*** Three\n' });
    await gotoApp(page);

    await page.getByTestId('toggle-sidebar').click();
    await page.getByTestId('tab-toc').click();

    await expect(page.getByTestId('toc-item')).toHaveCount(3);
    await expect(page.getByTestId('toc-item').first()).toContainText('One');
  });
});
