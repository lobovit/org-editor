import hljs from 'highlight.js/lib/core';
import javascript from 'highlight.js/lib/languages/javascript';
import typescript from 'highlight.js/lib/languages/typescript';
import python from 'highlight.js/lib/languages/python';
import go from 'highlight.js/lib/languages/go';
import css from 'highlight.js/lib/languages/css';
import xml from 'highlight.js/lib/languages/xml';
import bash from 'highlight.js/lib/languages/bash';
import shell from 'highlight.js/lib/languages/shell';
import lisp from 'highlight.js/lib/languages/lisp';
import json from 'highlight.js/lib/languages/json';
import sql from 'highlight.js/lib/languages/sql';
import yaml from 'highlight.js/lib/languages/yaml';
import markdown from 'highlight.js/lib/languages/markdown';
import c from 'highlight.js/lib/languages/c';
import cpp from 'highlight.js/lib/languages/cpp';
import java from 'highlight.js/lib/languages/java';
import ruby from 'highlight.js/lib/languages/ruby';
import rust from 'highlight.js/lib/languages/rust';
import plaintext from 'highlight.js/lib/languages/plaintext';

import { Document, DEFAULT_SETTINGS } from './document';
import { HtmlWriter, HighlightCodeBlockFn, RenderOptions, escapeHtml, nodeText } from './writer';
import { isModerncv, renderModerncv } from './moderncv';

const languages: [string, unknown][] = [
  ['javascript', javascript],
  ['js', javascript],
  ['typescript', typescript],
  ['ts', typescript],
  ['python', python],
  ['go', go],
  ['css', css],
  ['xml', xml],
  ['html', xml],
  ['bash', bash],
  ['sh', shell],
  ['shell', shell],
  ['lisp', lisp],
  ['elisp', lisp],
  ['json', json],
  ['sql', sql],
  ['yaml', yaml],
  ['yml', yaml],
  ['markdown', markdown],
  ['c', c],
  ['cpp', cpp],
  ['java', java],
  ['ruby', ruby],
  ['rust', rust],
  ['text', plaintext],
  ['org', plaintext],
];

for (const [name, language] of languages) {
  hljs.registerLanguage(name, language as never);
}

export const highlightCodeBlock: HighlightCodeBlockFn = (source, lang, inline, _params) => {
  const language = hljs.getLanguage(lang) ? lang : undefined;
  let inner: string;
  try {
    inner = language
      ? hljs.highlight(source, { language, ignoreIllegals: true }).value
      : escapeHtml(source);
  } catch {
    inner = escapeHtml(source);
  }
  if (inline) {
    return `<div class="highlight-inline"><pre><code class="hljs">${inner}</code></pre></div>`;
  }
  return `<div class="highlight"><pre><code class="hljs language-${escapeHtml(
    lang,
  )}">${inner}</code></pre></div>`;
};

export interface RenderResult {
  html: string;
  doc: Document;
}

export function renderOrg(
  input: string,
  options: RenderOptions & { path?: string; defaultSettings?: Record<string, string> } = {},
): RenderResult {
  const doc = new Document({ defaultSettings: options.defaultSettings });
  doc.parse(input, options.path ?? '');
  if (isModerncv(doc)) {
    return { html: renderModerncv(doc, { highlightCodeBlock }), doc };
  }
  const writer = new HtmlWriter({
    highlightCodeBlock,
    topLevelHLevel: options.topLevelHLevel ?? 2,
    includeToc: options.includeToc ?? false,
  });
  return { html: writer.render(doc), doc };
}

export function renderOrgToHtml(input: string, options: RenderOptions = {}): string {
  return renderOrg(input, options).html;
}

export { Document, DEFAULT_SETTINGS, HtmlWriter, escapeHtml, nodeText };
export { isModerncv, renderModerncv } from './moderncv';
export type { RenderOptions };
export * from './types';
