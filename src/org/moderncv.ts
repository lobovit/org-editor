import type { Document } from './document';
import { nodeText, escapeHtml } from './writer';
import type { HighlightCodeBlockFn } from './writer';
import { HtmlWriter } from './writer';
import type { HeadlineNode, OrgNode } from './types';

type ContactKind = 'phone' | 'email' | 'homepage' | 'linkedin' | 'github' | 'social' | 'address';

interface Contact {
  kind: ContactKind;
  text: string;
  href?: string;
}

interface ModerncvConfig {
  style: string;
  color: string;
  firstName: string;
  lastName: string;
  subtitle: string;
  contacts: Contact[];
}

interface LatexCommand {
  name: string;
  options: string;
  args: string[];
}

const DATE_END_REGEXP =
  /\s+((?:[A-Z][a-zA-Z]{2,9}\.?\s+\d{4}|\d{4})\s*[–—−-]\s*(?:[A-Z][a-zA-Z]{2,9}\.?\s+\d{4}|\d{4}|Present|Current|Atual|Hoje))\s*$/;

const MODERNCV_COLORS: Record<string, string> = {
  black: '#232323',
  blue: '#0b5394',
  'lightblue': '#3b82f6',
  orange: '#d97706',
  green: '#2f7d4f',
  red: '#b3261e',
  grey: '#6b7280',
  gray: '#6b7280',
  darkgrey: '#374151',
  darkgray: '#374151',
  burgundy: '#7b1f3a',
  purple: '#6b3fa0',
  teal: '#0f766e',
};

const SOCIAL_BASES: Record<string, string> = {
  linkedin: 'https://www.linkedin.com/in/',
  github: 'https://github.com/',
  gitlab: 'https://gitlab.com/',
  twitter: 'https://twitter.com/',
  x: 'https://x.com/',
  mastodon: 'https://mastodon.social/@',
  telegram: 'https://t.me/',
  whatsapp: 'https://wa.me/',
  stackoverflow: 'https://stackoverflow.com/users/',
  orcid: 'https://orcid.org/',
  researchgate: 'https://www.researchgate.net/profile/',
  scholar: 'https://scholar.google.com/citations?user=',
};

export function isModerncv(doc: Document): boolean {
  return /moderncv/i.test(doc.Get('LATEX_CLASS'));
}

function skipWhitespace(input: string, index: number): number {
  let i = index;
  while (i < input.length && /\s/.test(input[i])) {
    i += 1;
  }
  return i;
}

function skipLatexComment(input: string, index: number): number {
  const newline = input.indexOf('\n', index);
  return newline === -1 ? input.length : newline + 1;
}

function readCommandName(input: string, index: number): { name: string; next: number } {
  let i = index;
  let name = '';
  while (i < input.length && /[A-Za-z@]/.test(input[i])) {
    name += input[i];
    i += 1;
  }
  return { name, next: i };
}

function readOptionalArgument(input: string, index: number): { options: string; next: number } {
  const i = skipWhitespace(input, index);
  if (input[i] !== '[') {
    return { options: '', next: i };
  }
  const end = input.indexOf(']', i);
  if (end === -1) {
    return { options: '', next: i };
  }
  return { options: input.slice(i + 1, end), next: skipWhitespace(input, end + 1) };
}

function findClosingBrace(input: string, index: number): number {
  let depth = 0;
  for (let i = index; i < input.length; i += 1) {
    if (input[i] === '{') {
      depth += 1;
    } else if (input[i] === '}') {
      depth -= 1;
      if (depth === 0) {
        return i;
      }
    }
  }
  return -1;
}

function readBracedGroup(input: string, index: number): { value: string; next: number } | null {
  if (input[index] !== '{') {
    return null;
  }
  const end = findClosingBrace(input, index);
  if (end === -1) {
    return null;
  }
  return { value: input.slice(index + 1, end), next: skipWhitespace(input, end + 1) };
}

function readArguments(input: string, index: number): { args: string[]; next: number } {
  const args: string[] = [];
  let i = index;
  for (;;) {
    const group = readBracedGroup(input, i);
    if (!group) {
      return { args, next: i };
    }
    args.push(group.value);
    i = group.next;
  }
}

function readLatexCommand(input: string, index: number): { command: LatexCommand; next: number } | null {
  const { name, next: afterName } = readCommandName(input, index);
  if (!name) {
    return null;
  }
  const { options, next: afterOptions } = readOptionalArgument(input, afterName);
  const { args, next } = readArguments(input, afterOptions);
  return { command: { name, options, args }, next };
}

function parseLatexCommands(input: string): LatexCommand[] {
  const commands: LatexCommand[] = [];
  let i = 0;
  while (i < input.length) {
    if (input[i] === '%') {
      i = skipLatexComment(input, i);
      continue;
    }
    if (input[i] !== '\\') {
      i += 1;
      continue;
    }
    const parsed = readLatexCommand(input, i + 1);
    if (!parsed) {
      i += 1;
      continue;
    }
    commands.push(parsed.command);
    i = parsed.next;
  }
  return commands;
}

function normalizeUrl(value: string): string {
  if (/^[a-z][a-z0-9+.-]*:/i.test(value)) {
    return value;
  }
  return `https://${value.replace(/^\/+/, '')}`;
}

function socialUrl(network: string, handle: string): string {
  const key = network.toLowerCase();
  if (/^https?:\/\//i.test(handle)) {
    return handle;
  }
  const base = SOCIAL_BASES[key];
  if (base) {
    return `${base}${handle.replace(/^@/, '')}`;
  }
  return handle;
}

function hasContactKind(config: ModerncvConfig, kind: ContactKind): boolean {
  return config.contacts.some((contact) => contact.kind === kind);
}

function addPhone(config: ModerncvConfig, value: string): void {
  if (!value) {
    return;
  }
  const digits = value.replace(/[^\d+]/g, '');
  config.contacts.push({ kind: 'phone', text: value, href: `tel:${digits}` });
}

function addEmail(config: ModerncvConfig, value: string): void {
  if (!value) {
    return;
  }
  config.contacts.push({ kind: 'email', text: value, href: `mailto:${value}` });
}

function addHomepage(config: ModerncvConfig, value: string): void {
  if (!value) {
    return;
  }
  config.contacts.push({ kind: 'homepage', text: value, href: normalizeUrl(value) });
}

function addAddress(config: ModerncvConfig, args: string[]): void {
  const address = args.filter(Boolean).join(', ');
  if (address) {
    config.contacts.push({ kind: 'address', text: address });
  }
}

function socialKind(network: string): ContactKind {
  if (network === 'linkedin') {
    return 'linkedin';
  }
  if (network === 'github') {
    return 'github';
  }
  return 'social';
}

function addSocial(config: ModerncvConfig, network: string, handle: string): void {
  if (!handle) {
    return;
  }
  const key = network.toLowerCase();
  config.contacts.push({
    kind: socialKind(key),
    text: handle,
    href: socialUrl(key, handle),
  });
}

function applyLatexCommand(config: ModerncvConfig, command: LatexCommand): void {
  const [first = '', second = ''] = command.args;
  switch (command.name.toLowerCase()) {
    case 'moderncvstyle':
      config.style = first || 'classic';
      break;
    case 'moderncvcolor':
      config.color = (first || 'black').toLowerCase();
      break;
    case 'name':
      config.firstName = first;
      config.lastName = second;
      break;
    case 'title':
      config.subtitle = first;
      break;
    case 'phone':
      addPhone(config, first);
      break;
    case 'email':
      addEmail(config, first);
      break;
    case 'homepage':
      addHomepage(config, first);
      break;
    case 'social':
      addSocial(config, command.options || 'link', first);
      break;
    case 'address':
      addAddress(config, command.args);
      break;
    default:
      break;
  }
}

function addKeywordContactFallbacks(doc: Document, config: ModerncvConfig): void {
  if (!hasContactKind(config, 'email') && doc.Get('EMAIL')) {
    addEmail(config, doc.Get('EMAIL'));
  }
  if (!hasContactKind(config, 'homepage') && doc.Get('HOMEPAGE')) {
    addHomepage(config, doc.Get('HOMEPAGE'));
  }
  if (!hasContactKind(config, 'phone') && doc.Get('PHONE')) {
    addPhone(config, doc.Get('PHONE'));
  }
}

function parseModerncvConfig(doc: Document): ModerncvConfig {
  const config: ModerncvConfig = {
    style: 'classic',
    color: 'black',
    firstName: '',
    lastName: '',
    subtitle: '',
    contacts: [],
  };
  for (const command of parseLatexCommands(doc.Get('LATEX_HEADER'))) {
    applyLatexCommand(config, command);
  }
  addKeywordContactFallbacks(doc, config);
  return config;
}

function iconSvg(kind: ContactKind): string {
  const stroke =
    'fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"';
  switch (kind) {
    case 'phone':
      return `<svg viewBox="0 0 24 24" ${stroke} aria-hidden="true"><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.3 1.8.6 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.5c.9.3 1.8.5 2.7.6A2 2 0 0 1 22 16.9z"/></svg>`;
    case 'email':
      return `<svg viewBox="0 0 24 24" ${stroke} aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m4 7 8 6 8-6"/></svg>`;
    case 'homepage':
      return `<svg viewBox="0 0 24 24" ${stroke} aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.5 3.8 5.6 3.8 9S14.5 18.5 12 21C9.5 18.5 8.2 15.4 8.2 12S9.5 5.5 12 3z"/></svg>`;
    case 'linkedin':
      return `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M4.98 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5zM3 9h4v12H3zM9 9h3.8v1.7h.05c.53-1 1.83-2.05 3.77-2.05C20.5 8.65 22 10.6 22 14v7h-4v-6.2c0-1.5-.03-3.4-2.1-3.4-2.1 0-2.4 1.6-2.4 3.3V21H9z"/></svg>`;
    case 'github':
      return `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 0 0-3.16 19.49c.5.09.68-.22.68-.48v-1.7c-2.78.6-3.37-1.34-3.37-1.34-.45-1.16-1.1-1.47-1.1-1.47-.9-.62.07-.61.07-.61 1 .07 1.53 1.03 1.53 1.03.88 1.52 2.34 1.08 2.9.83.09-.65.35-1.09.63-1.34-2.22-.25-4.55-1.11-4.55-4.94 0-1.09.39-1.98 1.03-2.68-.1-.25-.45-1.27.1-2.65 0 0 .84-.27 2.75 1.02a9.6 9.6 0 0 1 5 0c1.91-1.29 2.75-1.02 2.75-1.02.55 1.38.2 2.4.1 2.65.64.7 1.03 1.59 1.03 2.68 0 3.84-2.34 4.69-4.57 4.93.36.31.68.92.68 1.85v2.74c0 .27.18.58.69.48A10 10 0 0 0 12 2z"/></svg>`;
    case 'address':
      return `<svg viewBox="0 0 24 24" ${stroke} aria-hidden="true"><path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0z"/><circle cx="12" cy="10" r="3"/></svg>`;
    default:
      return `<svg viewBox="0 0 24 24" ${stroke} aria-hidden="true"><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1.3 1.3"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1.3-1.3"/></svg>`;
  }
}

function renderContact(contact: Contact): string {
  const text = escapeHtml(contact.text);
  const content = contact.href
    ? `<a href="${escapeHtml(contact.href)}"${
        /^https?:/i.test(contact.href) ? ' target="_blank" rel="noopener noreferrer"' : ''
      }>${text}</a>`
    : text;
  return `<li class="cv__contact-item cv__contact-item--${contact.kind}">${iconSvg(
    contact.kind,
  )}<span>${content}</span></li>`;
}

function renderHeader(name: string, subtitle: string, contacts: Contact[]): string {
  const subtitleHtml = subtitle ? `<div class="cv__subtitle">${escapeHtml(subtitle)}</div>` : '';
  const contactHtml = contacts.length
    ? `<ul class="cv__contact">${contacts.map(renderContact).join('')}</ul>`
    : '';
  return `<header class="cv__header"><div class="cv__identity"><h1 class="cv__name">${escapeHtml(
    name,
  )}</h1>${subtitleHtml}</div>${contactHtml}</header>`;
}

function splitTitle(headline: HeadlineNode, writer: HtmlWriter): { date: string; heading: string } {
  let date = '';
  let heading = writer.toHtml(headline.title).trim();
  const plain = nodeText(headline.title).trimEnd();
  const match = DATE_END_REGEXP.exec(plain);
  if (match) {
    date = match[1].trim();
    const escaped = escapeHtml(date).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    heading = heading.replace(new RegExp(`\\s*${escaped}\\s*$`), '').trim();
  }
  return { date, heading };
}

function renderHeading(heading: string): string {
  const parts = heading.split(/\s*·\s*/);
  if (parts.length > 1) {
    return `<span class="cv__entry-org">${parts[0]}</span><span class="cv__entry-sep"> · </span><span class="cv__entry-role">${parts
      .slice(1)
      .join(' · ')}</span>`;
  }
  return heading;
}

function renderEntry(headline: HeadlineNode, writer: HtmlWriter): string {
  const { date, heading } = splitTitle(headline, writer);
  const body = renderChildren(headline.children, writer);
  const dateHtml = date ? `<div class="cv__entry-date">${escapeHtml(date)}</div>` : '';
  const bodyHtml = body ? `<div class="cv__entry-body">${body}</div>` : '';
  return `<article class="cv__entry"><div class="cv__entry-row"><div class="cv__entry-heading">${renderHeading(
    heading,
  )}</div>${dateHtml}</div>${bodyHtml}</article>`;
}

function renderChildren(nodes: OrgNode[], writer: HtmlWriter): string {
  return nodes
    .map((node) => {
      if (node.type === 'headline') {
        return renderEntry(node, writer);
      }
      if (node.type === 'keyword' || node.type === 'comment' || node.type === 'property-drawer') {
        return '';
      }
      return writer.toHtml([node]);
    })
    .join('');
}

function renderSection(headline: HeadlineNode, writer: HtmlWriter): string {
  const title = writer.toHtml(headline.title).trim();
  const body = renderChildren(headline.children, writer);
  return `<section class="cv__section"><h2 class="cv__section-title">${title}</h2><div class="cv__section-body">${body}</div></section>`;
}

interface CvIdentity {
  name: string;
  subtitle: string;
}

interface CvPartition {
  sections: HeadlineNode[];
  preamble: OrgNode[];
}

interface CvClasses {
  classes: string;
  accent: string;
}

function resolveIdentity(doc: Document, config: ModerncvConfig): CvIdentity {
  const nameFromParts = [config.firstName, config.lastName].filter(Boolean).join(' ').trim();
  const name = nameFromParts || doc.Get('TITLE') || doc.Get('AUTHOR') || 'Curriculum Vitae';
  const author = doc.Get('AUTHOR');
  const subtitle = config.subtitle || (author && author !== name ? author : '');
  return { name, subtitle };
}

function partitionCvNodes(nodes: OrgNode[]): CvPartition {
  const sections: HeadlineNode[] = [];
  const preamble: OrgNode[] = [];
  for (const node of nodes) {
    if (node.type === 'keyword' || node.type === 'comment' || node.type === 'property-drawer') {
      continue;
    }
    if (node.type === 'headline' && node.level === 1) {
      sections.push(node);
    } else {
      preamble.push(node);
    }
  }
  return { sections, preamble };
}

function resolveCvClasses(doc: Document, config: ModerncvConfig): CvClasses {
  const classOptions = doc.Get('LATEX_CLASS_OPTIONS');
  const fontClass = /\broman\b/i.test(classOptions) ? 'cv--serif' : 'cv--sans';
  const style = (config.style || 'classic').toLowerCase().replace(/[^a-z]/g, '') || 'classic';
  const accent = MODERNCV_COLORS[config.color] ?? MODERNCV_COLORS.black;
  return { classes: `cv cv--${style} ${fontClass}`, accent };
}

function renderPreamble(preamble: OrgNode[], writer: HtmlWriter): string {
  return preamble.length
    ? `<div class="cv__preamble">${renderChildren(preamble, writer)}</div>`
    : '';
}

export interface ModerncvRenderOptions {
  highlightCodeBlock?: HighlightCodeBlockFn;
}

export function renderModerncv(doc: Document, options: ModerncvRenderOptions = {}): string {
  const writer = new HtmlWriter({
    highlightCodeBlock: options.highlightCodeBlock,
    includeToc: false,
  });
  writer.bind(doc);

  const config = parseModerncvConfig(doc);
  const identity = resolveIdentity(doc, config);
  const { sections, preamble } = partitionCvNodes(doc.nodes);
  const { classes, accent } = resolveCvClasses(doc, config);
  const body = sections.map((section) => renderSection(section, writer)).join('');

  return `<div class="${classes}" style="--cv-accent:${accent}">${renderHeader(
    identity.name,
    identity.subtitle,
    config.contacts,
  )}${renderPreamble(preamble, writer)}${body}</div>`;
}
