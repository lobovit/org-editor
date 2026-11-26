import orgCss from './styles/org.css?raw';
import { escapeHtml, isModerncv, renderOrg } from './org';
import { locale, t } from './i18n';
import type { OrgFile } from './store/workspace';

const baseCss = `:root{
  --font-org: Lato, 'Segoe UI', 'Helvetica Neue', Helvetica, Arial, sans-serif;
  --font-mono: 'Roboto Mono', 'SFMono-Regular', Consolas, 'Liberation Mono', Menlo, monospace;
}
*{box-sizing:border-box}
html,body{margin:0;padding:0}
body{
  background:#ffffff;
  color:#2b2f33;
  font-family:var(--font-org);
  -webkit-font-smoothing:antialiased;
  text-rendering:optimizeLegibility;
}
.page{
  max-width:820px;
  margin:0 auto;
  padding:56px 28px 96px;
}
@media (max-width:640px){.page{padding:32px 18px 64px}}
@media print{
  body{background:#fff}
  .page{max-width:none;padding:0}
  .org-preview a{color:inherit;text-decoration:underline}
  .org-preview pre{white-space:pre-wrap}
}`;

async function renderDiagrams(html: string): Promise<string> {
  if (!html.includes('class="mermaid"')) {
    return html;
  }
  const { renderMermaidInHtml } = await import('./diagrams');
  return renderMermaidInHtml(html);
}

export async function buildHtmlDocument(name: string, content: string): Promise<string> {
  const { html, doc } = renderOrg(content, { includeToc: true });
  const rendered = await renderDiagrams(html);
  const cv = isModerncv(doc);
  const title = name.replace(/\.org$/i, '').trim() || t('export.document');
  const lang = locale.value === 'pt' ? 'pt-BR' : 'en';
  return `<!doctype html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="generator" content="org-editor">
<title>${escapeHtml(title)}</title>
<style>
${baseCss}
${orgCss}
</style>
</head>
<body>
<main class="page${cv ? ' page--cv' : ''} org-preview">
${rendered}
</main>
</body>
</html>
`;
}

export function download(filename: string, content: string, mime = 'text/plain'): void {
  const blob = new Blob([content], { type: `${mime};charset=utf-8` });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export function exportOrg(file: OrgFile): void {
  const name = /\.org$/i.test(file.name) ? file.name : `${file.name}.org`;
  download(name, file.content, 'text/plain');
}

export async function exportHtml(file: OrgFile): Promise<void> {
  const base = file.name.replace(/\.org$/i, '');
  const html = await buildHtmlDocument(file.name, file.content);
  download(`${base}.html`, html, 'text/html');
}

function openPrintWindow(html: string): void {
  const win = window.open('', '_blank');
  if (!win) {
    return;
  }
  win.document.open();
  win.document.write(html);
  win.document.close();
  win.focus();
  setTimeout(() => win.print(), 350);
}

/**
 * Print using the browser pipeline (vector text, selectable). A hidden
 * same-origin iframe holds the standalone document, so the user can print or
 * pick "Save as PDF" without leaving the editor.
 */
function openPrintDialog(html: string): void {
  const iframe = document.createElement('iframe');
  iframe.setAttribute('aria-hidden', 'true');
  iframe.style.position = 'fixed';
  iframe.style.left = '-10000px';
  iframe.style.top = '0';
  iframe.style.width = '1024px';
  iframe.style.height = '768px';
  iframe.style.border = '0';
  document.body.appendChild(iframe);

  const win = iframe.contentWindow;
  if (!win) {
    iframe.remove();
    openPrintWindow(html);
    return;
  }

  win.document.open();
  win.document.write(html);
  win.document.close();

  let printed = false;
  const remove = (): void => {
    if (iframe.parentNode) {
      iframe.remove();
    }
  };
  const trigger = (): void => {
    if (printed) {
      return;
    }
    printed = true;
    win.onafterprint = remove;
    try {
      win.focus();
      win.print();
    } catch {
      remove();
      openPrintWindow(html);
      return;
    }
    setTimeout(remove, 60_000);
  };

  const waitReady = (): void => {
    if (win.document.readyState === 'complete') {
      setTimeout(trigger, 120);
    } else {
      setTimeout(waitReady, 80);
    }
  };
  waitReady();
  setTimeout(trigger, 1500);
}

export async function printDocument(file: OrgFile): Promise<void> {
  const html = await buildHtmlDocument(file.name, file.content);
  openPrintDialog(html);
}

export async function exportPdf(file: OrgFile): Promise<void> {
  await printDocument(file);
}

export async function copyHtml(file: OrgFile): Promise<void> {
  const html = await buildHtmlDocument(file.name, file.content);
  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(html);
    return;
  }
  const textarea = document.createElement('textarea');
  textarea.value = html;
  textarea.style.position = 'fixed';
  textarea.style.opacity = '0';
  document.body.appendChild(textarea);
  textarea.select();
  document.execCommand('copy');
  textarea.remove();
}

export function readFileAsText(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ''));
    reader.onerror = () => reject(reader.error ?? new Error('Falha ao ler o arquivo'));
    reader.readAsText(file);
  });
}
