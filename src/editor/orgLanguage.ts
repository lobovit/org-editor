import { StreamLanguage } from '@codemirror/language';
import type { StreamParser, StringStream } from '@codemirror/language';
import { HighlightStyle } from '@codemirror/language';
import { Tag, tags as t } from '@lezer/highlight';

interface OrgStreamState {
  block: boolean;
  drawer: boolean;
  inHeadline: boolean;
}

export const orgTags = {
  bullet: Tag.define(),
  table: Tag.define(),
  todo: Tag.define(),
  priority: Tag.define(),
  tag: Tag.define(),
  drawer: Tag.define(),
  timestamp: Tag.define(),
  footnote: Tag.define(),
  entity: Tag.define(),
  blockDelimiter: Tag.define(),
};

const todoKeywords = /^(TODO|DONE|NEXT|WAITING|HOLD|CANCELLED|CANCELED|IN-PROGRESS)\b/;
const drawerBegin = /^\s*:\S+:\s*$/i;
const drawerEnd = /^\s*:END:/i;
const blockBegin = /^\s*#\+BEGIN_/i;
const blockEnd = /^\s*#\+END_/i;
const lineConstructs: [RegExp, string][] = [
  [/^\s*:\S+:\s*$/i, 'drawer'],
  [/^\s*#\+[A-Za-z_]+:/, 'keyword'],
  [/^\s*#(?:\s|$)/, 'comment'],
  [/^\s*-{5,}\s*$/, 'contentSeparator'],
  [/^\s*\|/, 'table'],
  [/^\s*(?:[-+]|\d+[.)])\s+/, 'bullet'],
  [/^\s+\*(?=\s)\s*/, 'bullet'],
  [/^\s*:\s/, 'string'],
];
const inlineConstructs: [RegExp, string][] = [
  [/^\[\[[^\]\n]*\](\[[^\]\n]*\])?\]/, 'link'],
  [/^\[fn:[^\]\n]*\]/, 'footnote'],
  [/^<[0-9]{4}-[0-9]{2}-[0-9]{2}[^>\n]*>/, 'timestamp'],
  [/^\\[A-Za-z][A-Za-z0-9]*(\{\})?/, 'entity'],
  [/^(?:\$[^$\n]+\$|\\(?:\(.*?\)|\[.*?\]))/, 'string'],
  [/^\*[^*\s][^*\n]*\*/, 'strong'],
  [/^\/[^/\s][^/\n]*\//, 'emphasis'],
  [/^\+[^+\s][^+\n]*\+/, 'strikethrough'],
  [/^~[^~\s][^~\n]*~/, 'monospace'],
  [/^=[^=\s][^=\n]*=/, 'string'],
];

type TokenResult = string | null | undefined;
type TokenHandler = (stream: StringStream, state: OrgStreamState) => TokenResult;

function prepareLine(stream: StringStream, state: OrgStreamState): void {
  if (!stream.sol()) {
    return;
  }
  state.inHeadline = false;
  if (drawerBegin.test(stream.string) && !drawerEnd.test(stream.string)) {
    state.drawer = true;
  }
}

const tokenBlock: TokenHandler = (stream, state) => {
  if (!state.block) {
    return undefined;
  }
  if (stream.sol() && blockEnd.test(stream.string)) {
    state.block = false;
    stream.skipToEnd();
    return 'blockDelimiter';
  }
  stream.skipToEnd();
  return 'string';
};

const tokenDrawer: TokenHandler = (stream, state) => {
  if (!state.drawer) {
    return undefined;
  }
  if (stream.sol() && drawerEnd.test(stream.string)) {
    state.drawer = false;
    stream.skipToEnd();
    return 'drawer';
  }
  stream.skipToEnd();
  return 'comment';
};

const tokenHeadline: TokenHandler = (stream, state) => {
  if (!state.inHeadline) {
    return undefined;
  }
  if (stream.match(/^\s+/)) {
    return null;
  }
  if (stream.match(/\[#[A-C]\]/)) {
    return 'priority';
  }
  if (stream.match(todoKeywords)) {
    return 'todo';
  }
  const rest = stream.string.slice(stream.pos);
  const tagMatch = /^(.*?)(\s+:[A-Za-z0-9_@#%:]+:\s*)$/.exec(rest);
  if (tagMatch && tagMatch[1].length > 0) {
    stream.pos += tagMatch[1].length;
    return 'heading';
  }
  if (/^\s*:[A-Za-z0-9_@#%:]+:\s*$/.test(rest)) {
    stream.skipToEnd();
    return 'tag';
  }
  stream.skipToEnd();
  return 'heading';
};

function matchLineConstruct(stream: StringStream): TokenResult {
  for (const [pattern, token] of lineConstructs) {
    if (stream.match(pattern)) {
      if (token !== 'bullet') {
        stream.skipToEnd();
      }
      return token;
    }
  }
  return undefined;
}

const tokenLineStart: TokenHandler = (stream, state) => {
  if (!stream.sol()) {
    return undefined;
  }
  if (blockBegin.test(stream.string)) {
    state.block = true;
    stream.skipToEnd();
    return 'blockDelimiter';
  }
  if (stream.match(/^\*+(?=\s)/)) {
    state.inHeadline = true;
    return 'heading';
  }
  return matchLineConstruct(stream);
};

const tokenInline: TokenHandler = (stream) => {
  if (stream.match(/^\[[ X-]\]/)) {
    return 'atom';
  }
  const rest = stream.string.slice(stream.pos);
  for (const [pattern, token] of inlineConstructs) {
    const match = pattern.exec(rest);
    if (match) {
      stream.pos += match[0].length;
      return token;
    }
  }
  return undefined;
};

const tokenHandlers: TokenHandler[] = [
  tokenBlock,
  tokenDrawer,
  tokenHeadline,
  tokenLineStart,
  tokenInline,
];

const orgParser: StreamParser<OrgStreamState> = {
  name: 'org',
  startState: () => ({ block: false, drawer: false, inHeadline: false }),
  token(stream, state) {
    prepareLine(stream, state);
    for (const handler of tokenHandlers) {
      const result = handler(stream, state);
      if (result !== undefined) {
        return result;
      }
    }
    stream.next();
    return null;
  },
};

export const orgLanguage = StreamLanguage.define(orgParser);

export const orgHighlightStyle = HighlightStyle.define([
  { tag: t.heading, color: 'var(--tok-heading)', fontWeight: '700' },
  { tag: orgTags.todo, color: 'var(--tok-todo)', fontWeight: '700' },
  { tag: orgTags.priority, color: 'var(--tok-priority)', fontWeight: '700' },
  { tag: orgTags.tag, color: 'var(--tok-tag)' },
  { tag: t.keyword, color: 'var(--tok-keyword)' },
  { tag: t.atom, color: 'var(--tok-atom)' },
  { tag: orgTags.bullet, color: 'var(--tok-bullet)', fontWeight: '700' },
  { tag: orgTags.table, color: 'var(--tok-table)' },
  { tag: t.meta, color: 'var(--tok-meta)' },
  { tag: orgTags.blockDelimiter, color: 'var(--tok-block)', fontWeight: '700' },
  { tag: orgTags.drawer, color: 'var(--tok-block)', fontWeight: '600' },
  { tag: t.comment, color: 'var(--tok-comment)', fontStyle: 'italic' },
  { tag: t.link, color: 'var(--tok-link)', textDecoration: 'underline' },
  { tag: t.url, color: 'var(--tok-link)' },
  { tag: orgTags.footnote, color: 'var(--tok-link)' },
  { tag: orgTags.timestamp, color: 'var(--tok-timestamp)' },
  { tag: orgTags.entity, color: 'var(--tok-entity)' },
  { tag: t.string, color: 'var(--tok-string)' },
  { tag: t.strong, color: 'var(--tok-strong)', fontWeight: '700' },
  { tag: t.emphasis, color: 'var(--tok-emphasis)', fontStyle: 'italic' },
  { tag: t.strikethrough, color: 'var(--tok-strike)', textDecoration: 'line-through' },
  { tag: t.monospace, color: 'var(--tok-code)', fontFamily: 'var(--font-mono)' },
  { tag: t.contentSeparator, color: 'var(--tok-meta)' },
]);
