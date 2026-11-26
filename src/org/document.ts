import {
  BlockNode,
  ColumnInfo,
  ColumnNode,
  CommentNode,
  DescriptiveListItemNode,
  DrawerNode,
  EmphasisNode,
  ExampleNode,
  FootnoteDefinitionNode,
  HeadlineNode,
  HorizontalRuleNode,
  InlineBlockNode,
  KeywordNode,
  LatexBlockNode,
  LatexFragmentNode,
  LinkNode,
  ListNode,
  ListItemNode,
  MacroNode,
  Metadata,
  NIL_TOKEN,
  NodeWithMetaNode,
  NodeWithNameNode,
  OrgNode,
  Outline,
  OutlineSection,
  ParagraphNode,
  PropertyDrawerNode,
  ResultNode,
  RowNode,
  StatisticNode,
  TableNode,
  TextNode,
  TimestampNode,
  Token,
} from './types';

/* ----------------------------- regexes ----------------------------- */

const headlineRegexp = /^([*]+)\s+(.*)/;
const tagRegexp = /(.*?)\s+(:[\p{L}0-9_@#%:]+:\s*$)/u;

const beginDrawerRegexp = /^(\s*):(\S+):\s*$/;
const endDrawerRegexp = /^(\s*):END:\s*$/i;
const propertyRegexp = /^(\s*):(\S+):(\s+(.*)$|$)/;

const beginBlockRegexp = /^(\s*)#\+BEGIN_(\w+)(.*)/i;
const endBlockRegexp = /^(\s*)#\+END_(\w+)/i;
const beginLatexBlockRegexp = /^(\s*)\\begin{([^}]+)}(\s*)$/i;
const endLatexBlockRegexp = /^(\s*)\\end{([^}]+)}(\s*)$/i;
const resultRegexp = /^(\s*)#\+RESULTS:/i;
const exampleLineRegexp = /^(\s*):(\s(.*)|\s*$)/;
const exampleBlockEscapeRegexp = /(^|\n)([ \t]*),([ \t]*)(\*|,\*|#\+|,#\+)/g;

const unorderedListRegexp = /^(\s*)([+*-])(\s+(.*)|$)/;
const orderedListRegexp = /^(\s*)(([0-9]+|[a-zA-Z])[.)])(\s+(.*)|$)/;
const descriptiveListItemRegexp = /\s::(\s|$)/;
const listItemValueRegexp = /\[@(\d+)\]\s/;
const listItemStatusRegexp = /\[( |X|-)\]\s/;

const tableSeparatorRegexp = /^(\s*)(\|[+-|]*)\s*$/;
const tableRowRegexp = /^(\s*)(\|.*)/;
const columnAlignAndLengthRegexp = /^<(l|c|r)?(\d+)?>$/;

const horizontalRuleRegexp = /^(\s*)-{5,}\s*$/;
const plainTextRegexp = /^(\s*)(.*)/;
const keywordRegexp = /^(\s*)#\+([^:]+):(\s+(.*)|$)/;
const commentRegexp = /^(\s*)#\s(.*)/;
const footnoteDefinitionRegexp = /^\[fn:([\w-]+)\](\s+(.+)|\s*$)/;

/* --------------------------- inline regexes --------------------------- */

const subScriptSuperScriptRegexp = /^([_^]){([^{}]+?)}/;
const timestampRegexp = /^<(\d{4}-\d{2}-\d{2})( [A-Za-z]+)?( \d{2}:\d{2})?( \+\d+[dwmy])?>/;
const footnoteRegexp = /^\[fn:([\w-]*?)(:(.*?))?\]/;
const statisticsTokenRegexp = /^\[(\d+\/\d+|\d+%)\]/;
const latexFragmentRegexp = /^\\begin{(\w+)}([\s\S]*)\\end{(\w+)}/;
const inlineBlockRegexp = /^src_(\w+)(\[([^\]]*)\])?{([^}]*)}/;
const inlineExportBlockRegexp = /^@@(\w+):([\s\S]*?)@@/;
const macroRegexp = /^\{\{\{(.*)\((.*)\)\}\}\}/;
const autolinkProtocols = /^(https?|ftp|file)$/;
const imageExtensionRegexp = /^[.](png|gif|jpe?g|svg|tiff?|webp|x[bp]m|p[bgpn]m)$/i;
const videoExtensionRegexp = /^[.](webm|mp4)$/i;

const validURLCharacters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-._~:/?#[]@!$&\'()*+,;=';

const latexFragmentPairs: Record<string, string> = {
  '\\(': '\\)',
  '\\[': '\\]',
  '$$': '$$',
  $: '$',
};

/* ----------------------------- helpers ----------------------------- */

export function isSpaceChar(code: number): boolean {
  return /\s/u.test(String.fromCodePoint(code));
}

function isLetter(char: string): boolean {
  return /[A-Za-z]/.test(char);
}

export function splitFieldsFunc(input: string, sep: string): string[] {
  const result: string[] = [];
  let current = '';
  for (const ch of input) {
    if (ch === sep) {
      if (current !== '') {
        result.push(current);
        current = '';
      }
    } else {
      current += ch;
    }
  }
  if (current !== '') {
    result.push(current);
  }
  return result;
}

function isLowSurrogate(code: number): boolean {
  return code >= 0xdc00 && code <= 0xdfff;
}

function isHighSurrogate(code: number): boolean {
  return code >= 0xd800 && code <= 0xdbff;
}

function codePointLength(value: number): number {
  if (Number.isNaN(value)) {
    return 0;
  }
  return value > 0xffff ? 2 : 1;
}

function prevRune(input: string, i: number): number {
  if (i <= 0) {
    return Number.NaN;
  }
  const isPair =
    i >= 2 &&
    isLowSurrogate(input.charCodeAt(i - 1)) &&
    isHighSurrogate(input.charCodeAt(i - 2));
  return input.codePointAt(isPair ? i - 2 : i - 1) ?? Number.NaN;
}

function nextRune(input: string, i: number): number {
  const cp = input.codePointAt(i);
  if (cp === undefined) {
    return Number.NaN;
  }
  const size = cp > 0xffff ? 2 : 1;
  const cp2 = input.codePointAt(i + size);
  return cp2 === undefined ? Number.NaN : cp2;
}

function isValidPreChar(code: number): boolean {
  if (Number.isNaN(code)) {
    return true;
  }
  return isSpaceChar(code) || '-({\'"'.includes(String.fromCodePoint(code));
}

function isValidPostChar(code: number): boolean {
  if (Number.isNaN(code)) {
    return true;
  }
  return isSpaceChar(code) || '-.,:!?;\'")}[\\'.includes(String.fromCodePoint(code));
}

function isValidBorderChar(code: number): boolean {
  if (Number.isNaN(code)) {
    return false;
  }
  return !isSpaceChar(code);
}

function hasValidPreAndBorderChars(input: string, i: number): boolean {
  return isValidBorderChar(nextRune(input, i)) && isValidPreChar(prevRune(input, i));
}

function hasValidPostAndBorderChars(input: string, i: number): boolean {
  return isValidPostChar(nextRune(input, i)) && isValidBorderChar(prevRune(input, i));
}

function trimFastTags(tags: string[]): string[] {
  return tags.map((tag) => {
    const lParen = tag.lastIndexOf('(');
    const rParen = tag.lastIndexOf(')');
    const end = tag.length - 1;
    if (lParen === end - 2 && rParen === end) {
      return tag.slice(0, end - 2);
    }
    return tag;
  });
}

function parseLanguageParameters(language: string): string[] {
  const tokens = language.split(/\s+/).filter(Boolean);
  if (tokens.length === 0) {
    return [];
  }
  const parameters = [tokens[0]];
  for (let i = 1; i < tokens.length; i += 1) {
    const key = tokens[i];
    const next = tokens[i + 1];
    if (next !== undefined && !next.startsWith('-')) {
      parameters.push(key, next);
      i += 1;
    } else {
      parameters.push(key, '');
    }
  }
  return parameters;
}

function parseKeywordParameter(part: string): [string, string] {
  const index = part.indexOf(' ');
  if (index === -1) {
    return [`:${part}`, ''];
  }
  return [`:${part.slice(0, index)}`, part.slice(index + 1).trim()];
}

function splitParameters(s: string): string[] {
  const [language, ...keywordParts] = s.split(' :');
  const parameters = parseLanguageParameters((language ?? '').trim());
  for (const part of keywordParts) {
    parameters.push(...parseKeywordParameter(part));
  }
  return parameters;
}

function parameterMap(params: string[]): Record<string, string> {
  const map: Record<string, string> = {};
  if (params.length === 0) {
    return map;
  }
  map[':lang'] = params[0];
  for (let i = 1; i + 1 < params.length; i += 2) {
    map[params[i]] = params[i + 1];
  }
  return map;
}

export function isRawTextBlock(name: string): boolean {
  return name === 'SRC' || name === 'EXAMPLE' || name === 'EXPORT';
}

function consumeHeadlinePriority(text: string): { value: string; text: string } {
  if (text.length >= 4 && text.slice(0, 2) === '[#' && 'ABC'.includes(text[2]) && text[3] === ']') {
    return { value: text[2], text: text.slice(4).trim() };
  }
  return { value: '', text };
}

function consumeHeadlineComment(text: string): { value: boolean; text: string } {
  if (text.startsWith('COMMENT ')) {
    return { value: true, text: text.slice('COMMENT '.length) };
  }
  return { value: false, text };
}

function consumeHeadlineTags(text: string): { value: string[]; text: string } {
  const match = tagRegexp.exec(text);
  if (match) {
    return { value: match[2].split(':').filter(Boolean), text: match[1] };
  }
  return { value: [], text };
}

function trimIndentUpTo(max: number): (line: string) => string {
  return (line: string) => {
    let i = 0;
    for (; i < line.length && i < max && isSpaceChar(line.codePointAt(i)!); i += 1) {
      // skip up to `max` whitespace characters
    }
    return line.slice(i);
  };
}

/* ----------------------------- tokenizer ----------------------------- */

type LexFn = (line: string) => Token | null;

const lexHeadline: LexFn = (line) => {
  const m = headlineRegexp.exec(line);
  if (m) {
    return { kind: 'headline', lvl: 0, content: m[2], matches: m };
  }
  return null;
};

const lexDrawer: LexFn = (line) => {
  const end = endDrawerRegexp.exec(line);
  if (end) {
    return { kind: 'endDrawer', lvl: end[1].length, content: '', matches: end };
  }
  const begin = beginDrawerRegexp.exec(line);
  if (begin) {
    return {
      kind: 'beginDrawer',
      lvl: begin[1].length,
      content: begin[2].toUpperCase(),
      matches: begin,
    };
  }
  return null;
};

const lexBlock: LexFn = (line) => {
  const begin = beginBlockRegexp.exec(line);
  if (begin) {
    return {
      kind: 'beginBlock',
      lvl: begin[1].length,
      content: begin[2].toUpperCase(),
      matches: begin,
    };
  }
  const end = endBlockRegexp.exec(line);
  if (end) {
    return {
      kind: 'endBlock',
      lvl: end[1].length,
      content: end[2].toUpperCase(),
      matches: end,
    };
  }
  return null;
};

const lexLatexBlock: LexFn = (line) => {
  const begin = beginLatexBlockRegexp.exec(line);
  if (begin) {
    return {
      kind: 'beginLatexBlock',
      lvl: begin[1].length,
      content: begin[2].toUpperCase(),
      matches: begin,
    };
  }
  const end = endLatexBlockRegexp.exec(line);
  if (end) {
    return {
      kind: 'endLatexBlock',
      lvl: end[1].length,
      content: end[2].toUpperCase(),
      matches: end,
    };
  }
  return null;
};

const lexResult: LexFn = (line) => {
  const m = resultRegexp.exec(line);
  if (m) {
    return { kind: 'result', lvl: m[1].length, content: '', matches: m };
  }
  return null;
};

const lexList: LexFn = (line) => {
  const unordered = unorderedListRegexp.exec(line);
  if (unordered) {
    return {
      kind: 'unorderedList',
      lvl: unordered[1].length,
      content: unordered[4] ?? '',
      matches: unordered,
    };
  }
  const ordered = orderedListRegexp.exec(line);
  if (ordered) {
    return {
      kind: 'orderedList',
      lvl: ordered[1].length,
      content: ordered[5] ?? '',
      matches: ordered,
    };
  }
  return null;
};

const lexTable: LexFn = (line) => {
  const sep = tableSeparatorRegexp.exec(line);
  if (sep) {
    return { kind: 'tableSeparator', lvl: sep[1].length, content: sep[2], matches: sep };
  }
  const row = tableRowRegexp.exec(line);
  if (row) {
    return { kind: 'tableRow', lvl: row[1].length, content: row[2], matches: row };
  }
  return null;
};

const lexHorizontalRule: LexFn = (line) => {
  const m = horizontalRuleRegexp.exec(line);
  if (m) {
    return { kind: 'horizontalRule', lvl: m[1].length, content: '', matches: m };
  }
  return null;
};

const lexKeywordOrComment: LexFn = (line) => {
  const keyword = keywordRegexp.exec(line);
  if (keyword) {
    return {
      kind: 'keyword',
      lvl: keyword[1].length,
      content: keyword[2],
      matches: keyword,
    };
  }
  const comment = commentRegexp.exec(line);
  if (comment) {
    return { kind: 'comment', lvl: comment[1].length, content: comment[2], matches: comment };
  }
  return null;
};

const lexFootnoteDefinition: LexFn = (line) => {
  const m = footnoteDefinitionRegexp.exec(line);
  if (m) {
    return { kind: 'footnoteDefinition', lvl: 0, content: m[1], matches: m };
  }
  return null;
};

const lexExample: LexFn = (line) => {
  const m = exampleLineRegexp.exec(line);
  if (m) {
    return { kind: 'example', lvl: m[1].length, content: m[3] ?? '', matches: m };
  }
  return null;
};

const lexText: LexFn = (line) => {
  const m = plainTextRegexp.exec(line);
  if (m) {
    return { kind: 'text', lvl: m[1].length, content: m[2], matches: m };
  }
  return null;
};

const lexFns: LexFn[] = [
  lexHeadline,
  lexDrawer,
  lexBlock,
  lexResult,
  lexList,
  lexTable,
  lexHorizontalRule,
  lexKeywordOrComment,
  lexFootnoteDefinition,
  lexExample,
  lexLatexBlock,
  lexText,
];

export function tokenizeLine(line: string): Token {
  for (const lexFn of lexFns) {
    const token = lexFn(line);
    if (token) {
      return token;
    }
  }
  return { ...NIL_TOKEN, content: line };
}

/* ----------------------------- stop type ----------------------------- */

type StopFn = (doc: Document, index: number) => boolean;

interface InlineTokenResult {
  rewind: number;
  consumed: number;
  node: OrgNode | null;
}

function inlineResult(consumed: number, node: OrgNode | null, rewind = 0): InlineTokenResult {
  return { consumed, node, rewind };
}

interface InlineScanState {
  current: number;
  previous: number;
}

function consumeInlineResult(
  nodes: OrgNode[],
  input: string,
  state: InlineScanState,
  result: InlineTokenResult,
): void {
  state.current -= result.rewind;
  if (result.consumed === 0) {
    state.current += 1;
    return;
  }
  if (state.current > state.previous) {
    nodes.push({ type: 'text', content: input.slice(state.previous, state.current) });
  }
  if (result.node) {
    nodes.push(result.node);
  }
  state.current += result.consumed;
  state.previous = state.current;
}

export interface ParseOptions {
  defaultSettings?: Record<string, string>;
}

export const DEFAULT_SETTINGS: Record<string, string> = {
  TODO: 'TODO | DONE',
  EXCLUDE_TAGS: 'noexport',
  OPTIONS: 'toc:t <:t e:t f:t pri:t todo:t tags:t title:t ealb:nil',
};

/* ----------------------------- Document ----------------------------- */

export class Document {
  tokens: Token[] = [];
  baseLvl = 0;
  maxEmphasisNewLines = 1;
  autoLink = true;
  path = '';
  bufferSettings: Record<string, string> = {};
  defaultSettings: Record<string, string>;
  macros: Record<string, string> = {};
  links: Record<string, string> = {};
  nodes: OrgNode[] = [];
  namedNodes: Record<string, OrgNode> = {};
  outline: Outline;
  error: Error | null = null;

  constructor(options: ParseOptions = {}) {
    this.defaultSettings = { ...DEFAULT_SETTINGS, ...(options.defaultSettings ?? {}) };
    const root: OutlineSection = { headline: null, parent: null, children: [] };
    this.outline = { root, last: root, count: 0 };
  }

  Get(key: string): string {
    if (key in this.bufferSettings) {
      return this.bufferSettings[key];
    }
    return this.defaultSettings[key] ?? '';
  }

  GetOption(key: string): string {
    const get = (settings: Record<string, string>): string => {
      const options = settings.OPTIONS ?? '';
      for (const field of options.split(/\s+/)) {
        if (field.startsWith(`${key}:`)) {
          return field.slice(key.length + 1);
        }
      }
      return '';
    };
    let value = get(this.bufferSettings);
    if (value === '') {
      value = get(this.defaultSettings);
    }
    return value === '' ? 'nil' : value;
  }

  parse(input: string, path = ''): this {
    this.path = path;
    try {
      this.tokens = input.split(/\r?\n/).map(tokenizeLine);
      const end: StopFn = (doc, i) => i >= doc.tokens.length;
      const [, nodes] = this.parseMany(0, end);
      this.nodes = nodes;
    } catch (err) {
      this.error = err as Error;
    }
    return this;
  }

  private parseOne(index: number, stop: StopFn): [number, OrgNode | null] {
    const token = this.tokens[index];
    let consumed = 0;
    let node: OrgNode | null = null;
    switch (token.kind) {
      case 'unorderedList':
      case 'orderedList':
        [consumed, node] = this.parseList(index, stop);
        break;
      case 'tableRow':
      case 'tableSeparator':
        [consumed, node] = this.parseTable(index, stop);
        break;
      case 'beginBlock':
        [consumed, node] = this.parseBlock(index, stop);
        break;
      case 'beginLatexBlock':
        [consumed, node] = this.parseLatexBlock(index, stop);
        break;
      case 'result':
        [consumed, node] = this.parseResult(index, stop);
        break;
      case 'beginDrawer':
        [consumed, node] = this.parseDrawer(index, stop);
        break;
      case 'text':
        [consumed, node] = this.parseParagraph(index, stop);
        break;
      case 'example':
        [consumed, node] = this.parseExample(index, stop);
        break;
      case 'horizontalRule':
        [consumed, node] = [1, { type: 'horizontal-rule' } as HorizontalRuleNode];
        break;
      case 'comment':
        [consumed, node] = [1, { type: 'comment', content: token.content } as CommentNode];
        break;
      case 'keyword':
        [consumed, node] = this.parseKeyword(index, stop);
        break;
      case 'headline':
        [consumed, node] = this.parseHeadline(index, stop);
        break;
      case 'footnoteDefinition':
        [consumed, node] = this.parseFootnoteDefinition(index, stop);
        break;
      default:
        break;
    }
    if (consumed !== 0) {
      return [consumed, node];
    }
    // Fall back to treating the line as plain text (mirrors go-org behavior).
    // This keeps parsing robust while the user is still typing, e.g. an
    // unterminated #+BEGIN_SRC block or a dangling drawer.
    const source = token.matches ? token.matches[0] : token.content;
    const m = plainTextRegexp.exec(source);
    if (m) {
      this.tokens[index] = { kind: 'text', lvl: m[1].length, content: m[2], matches: m };
      return this.parseOne(index, stop);
    }
    return [1, { type: 'text', content: token.content }];
  }

  private parseMany(index: number, stop: StopFn): [number, OrgNode[]] {
    const start = index;
    const nodes: OrgNode[] = [];
    while (index < this.tokens.length && !stop(this, index)) {
      const [consumed, node] = this.parseOne(index, stop);
      index += consumed;
      if (node) {
        nodes.push(node);
      }
    }
    return [index - start, nodes];
  }

  private addHeadline(headline: HeadlineNode): number {
    const current: OutlineSection = { headline, parent: null, children: [] };
    this.addSection(this.outline.last, current);
    if (!this.isHeadlineExcluded(headline)) {
      this.outline.count += 1;
    }
    this.outline.last = current;
    return this.outline.count;
  }

  private addSection(parent: OutlineSection, current: OutlineSection): void {
    if (!parent.headline || parent.headline.level < current.headline!.level) {
      parent.children.push(current);
      current.parent = parent;
    } else if (parent.parent) {
      this.addSection(parent.parent, current);
    } else {
      parent.children.push(current);
      current.parent = parent;
    }
  }

  isHeadlineExcluded(headline: HeadlineNode): boolean {
    if (headline.isComment) {
      return true;
    }
    const excluded = this.Get('EXCLUDE_TAGS')
      .split(/\s+/)
      .filter(Boolean);
    return excluded.some((tag) => headline.tags.includes(tag));
  }

  /* ----------------------------- headline ----------------------------- */

  private parseHeadline(index: number, parentStop: StopFn): [number, OrgNode] {
    const token = this.tokens[index];
    const level = (token.matches![1] ?? '').length;
    const meta = this.parseHeadlineMeta(token.content);

    const headline: HeadlineNode = {
      type: 'headline',
      index: 0,
      level,
      status: meta.status,
      isComment: meta.isComment,
      priority: meta.priority,
      title: [],
      tags: meta.tags,
      children: [],
    };
    headline.index = this.addHeadline(headline);
    headline.title = this.parseInline(meta.title);
    const consumed = this.attachHeadlineChildren(headline, index, level, parentStop);
    return [consumed + 1, headline];
  }

  private parseHeadlineMeta(raw: string): {
    status: string;
    priority: string;
    isComment: boolean;
    tags: string[];
    title: string;
  } {
    const todo = this.consumeTodoKeyword(raw);
    const priority = consumeHeadlinePriority(todo.text);
    const comment = consumeHeadlineComment(priority.text);
    const tags = consumeHeadlineTags(comment.text);
    return {
      status: todo.value,
      priority: priority.value,
      isComment: comment.value,
      tags: tags.value,
      title: tags.text,
    };
  }

  private consumeTodoKeyword(text: string): { value: string; text: string } {
    const keywords = trimFastTags(
      this.Get('TODO')
        .split(/\s+/)
        .flatMap((part) => part.split('|'))
        .filter(Boolean),
    );
    for (const keyword of keywords) {
      if (
        text.startsWith(keyword) &&
        text.length > keyword.length &&
        isSpaceChar(text.codePointAt(keyword.length)!)
      ) {
        return { value: keyword, text: text.slice(keyword.length + 1) };
      }
    }
    return { value: '', text };
  }

  private attachHeadlineChildren(
    headline: HeadlineNode,
    index: number,
    level: number,
    parentStop: StopFn,
  ): number {
    const stop: StopFn = (doc, i) =>
      parentStop(doc, i) ||
      (doc.tokens[i].kind === 'headline' && (doc.tokens[i].matches![1] ?? '').length <= level);
    const [consumed, nodes] = this.parseMany(index + 1, stop);
    if (nodes.length > 0 && nodes[0].type === 'property-drawer') {
      headline.properties = nodes[0] as PropertyDrawerNode;
      nodes.shift();
    }
    headline.children = nodes;
    return consumed;
  }

  /* ----------------------------- block ----------------------------- */

  private parseBlock(index: number, parentStop: StopFn): [number, OrgNode | null] {
    const start = index;
    const token = this.tokens[index];
    const name = token.content;
    const parameters = splitParameters(token.matches![3] ?? '');
    const stop: StopFn = (doc, i) =>
      i >= doc.tokens.length || (doc.tokens[i].kind === 'endBlock' && doc.tokens[i].content === name);

    const { children, next } = this.parseBlockChildren(
      index + 1,
      name,
      parameters,
      trimIndentUpTo(token.lvl),
      stop,
    );
    index = next;

    if (!this.isBlockEnd(index, name)) {
      return [0, null];
    }

    const block: BlockNode = { type: 'block', name, parameters, children };
    if (name === 'SRC') {
      const [consumed, result] = this.parseSrcBlockResult(index + 1, parentStop);
      if (result) {
        block.result = result;
      }
      index += consumed;
    }
    return [index + 1 - start, block];
  }

  private parseBlockChildren(
    index: number,
    name: string,
    parameters: string[],
    trim: (line: string) => string,
    stop: StopFn,
  ): { children: OrgNode[]; next: number } {
    if (!isRawTextBlock(name)) {
      const [consumed, children] = this.parseMany(index, stop);
      return { children, next: index + consumed };
    }

    let rawText = '';
    for (; !stop(this, index); index += 1) {
      rawText += `${trim(this.tokens[index].matches![0])}\n`;
    }
    return { children: this.parseRawInline(this.unescapeRawBlock(name, parameters, rawText)), next: index };
  }

  private unescapeRawBlock(name: string, parameters: string[], rawText: string): string {
    const isOrgExample = name === 'SRC' && parameters[0] === 'org';
    if (name !== 'EXAMPLE' && !isOrgExample) {
      return rawText;
    }
    return rawText.replace(exampleBlockEscapeRegexp, '$1$2$3$4');
  }

  private isBlockEnd(index: number, name: string): boolean {
    return (
      index < this.tokens.length &&
      this.tokens[index].kind === 'endBlock' &&
      this.tokens[index].content === name
    );
  }

  private parseSrcBlockResult(index: number, parentStop: StopFn): [number, OrgNode | null] {
    const start = index;
    for (; !parentStop(this, index) && this.tokens[index].kind === 'text' && this.tokens[index].content === ''; index += 1) {
      // skip leading blank lines
    }
    if (parentStop(this, index) || this.tokens[index].kind !== 'result') {
      return [0, null];
    }
    const [consumed, result] = this.parseResult(index, parentStop);
    return [index - start + consumed, result];
  }

  private parseLatexBlock(index: number, parentStop: StopFn): [number, OrgNode | null] {
    const start = index;
    const token = this.tokens[index];
    const name = token.content;
    let rawText = '';
    const trim = trimIndentUpTo(Math.max(this.baseLvl, token.lvl));
    const stop: StopFn = (doc, i) =>
      i >= doc.tokens.length ||
      (doc.tokens[i].kind === 'endLatexBlock' && doc.tokens[i].content === name);
    for (; !stop(this, index); index += 1) {
      rawText += `${trim(this.tokens[index].matches![0])}\n`;
    }
    if (
      index >= this.tokens.length ||
      this.tokens[index].kind !== 'endLatexBlock' ||
      this.tokens[index].content !== name
    ) {
      return [0, null as unknown as OrgNode];
    }
    rawText += trim(this.tokens[index].matches![0]);
    const node: LatexBlockNode = { type: 'latex-block', content: this.parseRawInline(rawText) };
    return [index + 1 - start, node];
  }

  private parseExample(index: number, parentStop: StopFn): [number, OrgNode] {
    const start = index;
    const example: ExampleNode = { type: 'example', children: [] };
    for (; !parentStop(this, index) && this.tokens[index].kind === 'example'; index += 1) {
      example.children.push({ type: 'text', content: this.tokens[index].content, raw: true });
    }
    return [index - start, example];
  }

  private parseResult(index: number, parentStop: StopFn): [number, OrgNode | null] {
    if (index + 1 >= this.tokens.length) {
      return [0, null];
    }
    const [consumed, node] = this.parseOne(index + 1, parentStop);
    if (!node) {
      return [0, null];
    }
    const result: ResultNode = { type: 'result', node };
    return [consumed + 1, result];
  }

  /* ----------------------------- drawer ----------------------------- */

  private parseDrawer(index: number, parentStop: StopFn): [number, OrgNode | null] {
    const name = this.tokens[index].content.toUpperCase();
    if (name === 'PROPERTIES') {
      return this.parsePropertyDrawer(index, parentStop);
    }
    const start = index;
    const drawer: DrawerNode = { type: 'drawer', name, children: [] };
    index += 1;
    const stop: StopFn = (doc, i) => {
      if (parentStop(doc, i)) {
        return true;
      }
      const kind = doc.tokens[i].kind;
      return kind === 'beginDrawer' || kind === 'endDrawer' || kind === 'headline';
    };
    for (;;) {
      const [consumed, nodes] = this.parseMany(index, stop);
      index += consumed;
      drawer.children.push(...nodes);
      if (index < this.tokens.length && this.tokens[index].kind === 'beginDrawer') {
        drawer.children.push({
          type: 'paragraph',
          children: [{ type: 'text', content: `:${this.tokens[index].content}:` }],
        });
        index += 1;
      } else {
        break;
      }
    }
    if (index < this.tokens.length && this.tokens[index].kind === 'endDrawer') {
      index += 1;
    }
    return [index - start, drawer];
  }

  private parsePropertyDrawer(index: number, parentStop: StopFn): [number, OrgNode | null] {
    const start = index;
    const drawer: PropertyDrawerNode = { type: 'property-drawer', properties: [] };
    index += 1;
    const stop: StopFn = (doc, i) =>
      parentStop(doc, i) || (doc.tokens[i].kind !== 'text' && doc.tokens[i].kind !== 'beginDrawer');
    for (; !stop(this, index); index += 1) {
      const m = propertyRegexp.exec(this.tokens[index].matches![0]);
      if (!m) {
        return [0, null as unknown as OrgNode];
      }
      const k = m[2].toUpperCase();
      const v = (m[4] ?? '').trim();
      drawer.properties.push([k, v]);
    }
    if (index < this.tokens.length && this.tokens[index].kind === 'endDrawer') {
      index += 1;
    } else {
      return [0, null as unknown as OrgNode];
    }
    return [index - start, drawer];
  }

  /* ----------------------------- lists ----------------------------- */

  private parseList(index: number, parentStop: StopFn): [number, OrgNode] {
    const start = index;
    const lvl = this.tokens[index].lvl;
    const { main: listMainKind, kind } = listKind(this.tokens[index]);
    const list: ListNode = { type: 'list', kind: kind as ListNode['kind'], items: [] };
    const stop: StopFn = (doc, i) => {
      if (parentStop(doc, i) || doc.tokens[i].lvl !== lvl || !isListToken(doc.tokens[i])) {
        return true;
      }
      return listKind(doc.tokens[i]).main !== listMainKind;
    };
    while (!stop(this, index)) {
      const [consumed, node] = this.parseListItem(list, index, parentStop);
      index += consumed;
      list.items.push(node as ListItemNode | DescriptiveListItemNode);
    }
    return [index - start, list];
  }

  private parseListItem(
    list: ListNode,
    index: number,
    parentStop: StopFn,
  ): [number, OrgNode | null] {
    const start = index;
    const token = this.tokens[index];
    const bullet = token.matches![2];
    const prefix = this.parseListItemPrefix(list, token);

    const originalBaseLvl = this.baseLvl;
    this.baseLvl = prefix.baseLvl;
    this.tokens[index] = tokenizeLine(' '.repeat(prefix.minIndent) + prefix.content);
    const { nodes, next } = this.collectListItemChildren(
      index,
      start,
      prefix.minIndent,
      parentStop,
    );
    this.baseLvl = originalBaseLvl;

    if (list.kind === 'descriptive') {
      const item: DescriptiveListItemNode = {
        type: 'descriptive-list-item',
        bullet,
        status: prefix.status,
        term: this.parseInline(prefix.term),
        details: nodes,
      };
      return [next - start, item];
    }
    const item: ListItemNode = {
      type: 'list-item',
      bullet,
      status: prefix.status,
      value: prefix.value,
      children: nodes,
    };
    return [next - start, item];
  }

  private parseListItemPrefix(
    list: ListNode,
    token: Token,
  ): { content: string; status: string; value: string; term: string; minIndent: number; baseLvl: number } {
    const bullet = token.matches![2];
    let content = token.content;
    let status = '';
    let value = '';
    let term = '';
    const minIndent = token.lvl + bullet.length;
    let baseLvl = minIndent + 1;

    if (list.kind === 'ordered') {
      const match = listItemValueRegexp.exec(content);
      if (match) {
        value = match[1];
        content = content.slice('[@] '.length + match[1].length);
      }
    }
    const statusMatch = listItemStatusRegexp.exec(content);
    if (statusMatch) {
      status = statusMatch[1];
      content = content.slice('[ ] '.length);
    }
    if (list.kind === 'descriptive') {
      const match = descriptiveListItemRegexp.exec(content);
      if (match) {
        term = content.slice(0, match.index);
        content = content.slice(match.index + match[0].length);
        baseLvl = token.matches![0].indexOf(' ::') + 4;
      }
    }
    return { content, status, value, term, minIndent, baseLvl };
  }

  private collectListItemChildren(
    index: number,
    start: number,
    minIndent: number,
    parentStop: StopFn,
  ): { nodes: OrgNode[]; next: number } {
    const nodes: OrgNode[] = [];
    const stop: StopFn = (doc, i) => {
      if (parentStop(doc, i)) {
        return true;
      }
      const token = doc.tokens[i];
      return token.lvl < minIndent && !(token.kind === 'text' && token.content === '');
    };
    while (!stop(this, index) && (index <= start + 1 || !this.isSecondBlankLine(index))) {
      const [consumed, node] = this.parseOne(index, stop);
      index += consumed;
      if (node) {
        nodes.push(node);
      }
    }
    return { nodes, next: index };
  }

  private isSecondBlankLine(index: number): boolean {
    if (index - 1 <= 0) {
      return false;
    }
    const t1 = this.tokens[index - 1];
    const t2 = this.tokens[index];
    return t1.kind === 'text' && t2.kind === 'text' && t1.content === '' && t2.content === '';
  }

  /* ----------------------------- tables ----------------------------- */

  private parseTable(index: number, parentStop: StopFn): [number, OrgNode] {
    const start = index;
    const { rawRows, separatorIndices, next } = this.collectTableRows(index, parentStop);
    const columnInfos = getColumnInfos(rawRows);
    const rows = rawRows.map((rawColumns) => this.buildTableRow(rawColumns, columnInfos));
    const table: TableNode = { type: 'table', rows, separatorIndices, columnInfos };
    return [next - start, table];
  }

  private collectTableRows(
    index: number,
    parentStop: StopFn,
  ): { rawRows: string[][]; separatorIndices: number[]; next: number } {
    const start = index;
    const rawRows: string[][] = [];
    const separatorIndices: number[] = [];
    for (; !parentStop(this, index); index += 1) {
      const token = this.tokens[index];
      if (token.kind === 'tableRow') {
        rawRows.push(splitFieldsFunc(token.content, '|').map((cell) => cell.trim()));
      } else if (token.kind === 'tableSeparator') {
        separatorIndices.push(index - start);
        rawRows.push([]);
      } else {
        break;
      }
    }
    return { rawRows, separatorIndices, next: index };
  }

  private buildTableRow(rawColumns: string[], columnInfos: ColumnInfo[]): RowNode {
    const isSpecial = isSpecialRow(rawColumns);
    if (rawColumns.length === 0) {
      return { columns: [], isSpecial };
    }
    const columns: ColumnNode[] = columnInfos.map((info, index) => ({
      children: index < rawColumns.length ? this.parseInline(rawColumns[index]) : [],
      info,
    }));
    return { columns, isSpecial };
  }

  /* ----------------------------- keyword ----------------------------- */

  private parseKeyword(index: number, stop: StopFn): [number, OrgNode | null] {
    const k = parseKeywordToken(this.tokens[index]);
    switch (k.key) {
      case 'NAME':
        return this.parseNodeWithName(k, index, stop);
      case 'LINK': {
        const parts = splitFirst(k.value, ' ');
        if (parts) {
          this.links[parts[0]] = parts[1];
        }
        return [1, k];
      }
      case 'MACRO': {
        const parts = splitFirst(k.value, ' ');
        if (parts) {
          this.macros[parts[0]] = parts[1];
        }
        return [1, k];
      }
      case 'CAPTION':
      case 'ATTR_HTML': {
        const [consumed, node] = this.parseAffiliated(index, stop);
        if (consumed !== 0 && node) {
          return [consumed, node];
        }
        // fall through
        break;
      }
      default:
        break;
    }
    if (k.key in this.bufferSettings) {
      this.bufferSettings[k.key] = `${this.bufferSettings[k.key]}\n${k.value}`;
    } else {
      this.bufferSettings[k.key] = k.value;
    }
    return [1, k];
  }

  private parseNodeWithName(k: KeywordNode, index: number, stop: StopFn): [number, OrgNode | null] {
    if (stop(this, index + 1)) {
      return [0, null];
    }
    const [consumed, node] = this.parseOne(index + 1, stop);
    if (consumed === 0 || !node) {
      return [0, null];
    }
    this.namedNodes[k.value] = node;
    const result: NodeWithNameNode = { type: 'node-with-name', name: k.value, node };
    return [consumed + 1, result];
  }

  private parseAffiliated(index: number, stop: StopFn): [number, OrgNode | null] {
    const collected = this.collectAffiliated(index, stop);
    if (!collected) {
      return [0, null];
    }
    const [consumed, node] = this.parseOne(collected.next, stop);
    if (consumed === 0 || !node) {
      return [0, null];
    }
    const result: NodeWithMetaNode = {
      type: 'node-with-meta',
      node,
      meta: collected.meta,
    };
    return [collected.next + consumed - index, result];
  }

  private collectAffiliated(
    index: number,
    stop: StopFn,
  ): { meta: Metadata; next: number } | null {
    const meta: Metadata = { caption: [], htmlAttributes: [] };
    for (; !stop(this, index) && this.tokens[index].kind === 'keyword'; index += 1) {
      const keyword = parseKeywordToken(this.tokens[index]);
      if (keyword.key === 'CAPTION') {
        meta.caption.push(this.parseInline(keyword.value));
      } else if (keyword.key === 'ATTR_HTML') {
        meta.htmlAttributes.push(parseHtmlAttributes(keyword.value));
      } else {
        return null;
      }
    }
    return stop(this, index) ? null : { meta, next: index };
  }

  /* ----------------------------- footnote ----------------------------- */

  private parseFootnoteDefinition(index: number, parentStop: StopFn): [number, OrgNode] {
    const start = index;
    const name = this.tokens[index].content;
    this.tokens[index] = tokenizeLine(this.tokens[index].matches![2] ?? '');
    const stop: StopFn = (doc, i) =>
      parentStop(doc, i) ||
      (this.isSecondBlankLine(i) && i > start + 1) ||
      doc.tokens[i].kind === 'headline' ||
      doc.tokens[i].kind === 'footnoteDefinition';
    const [consumed, nodes] = this.parseMany(index, stop);
    const definition: FootnoteDefinitionNode = {
      type: 'footnote-definition',
      name,
      children: nodes,
      inline: false,
    };
    return [consumed, definition];
  }

  /* ----------------------------- paragraph ----------------------------- */

  private parseParagraph(index: number, parentStop: StopFn): [number, OrgNode] {
    const start = index;
    const lines = [this.tokens[index].content];
    const stop: StopFn = (doc, i) =>
      parentStop(doc, i) || doc.tokens[i].kind !== 'text' || doc.tokens[i].content === '';
    for (index += 1; !stop(this, index); index += 1) {
      const lvl = Math.max(this.tokens[index].lvl - this.baseLvl, 0);
      lines.push(' '.repeat(lvl) + this.tokens[index].content);
    }
    const paragraph: ParagraphNode = {
      type: 'paragraph',
      children: this.parseInline(lines.join('\n')),
    };
    return [index - start, paragraph];
  }

  /* ----------------------------- inline ----------------------------- */

  parseInline(input: string): OrgNode[] {
    const nodes: OrgNode[] = [];
    const state: InlineScanState = { current: 0, previous: 0 };
    while (state.current < input.length) {
      const result = this.parseInlineToken(input, state.current);
      consumeInlineResult(nodes, input, state, result);
    }
    if (state.previous < input.length) {
      nodes.push({ type: 'text', content: input.slice(state.previous) });
    }
    return nodes;
  }

  private parseInlineToken(input: string, start: number): InlineTokenResult {
    switch (input[start]) {
      case '^': {
        const [consumed, node] = this.parseSubOrSuperScript(input, start);
        return inlineResult(consumed, node);
      }
      case '_': {
        const [rewind, consumed, node] = this.parseSubScriptOrEmphasisOrInlineBlock(input, start);
        return inlineResult(consumed, node, rewind);
      }
      case '@': {
        const [consumed, node] = this.parseInlineExportBlock(input, start);
        return inlineResult(consumed, node);
      }
      case '*':
      case '/':
      case '+': {
        const [consumed, node] = this.parseEmphasis(input, start, false);
        return inlineResult(consumed, node);
      }
      case '=':
      case '~': {
        const [consumed, node] = this.parseEmphasis(input, start, true);
        return inlineResult(consumed, node);
      }
      case '[': {
        const [consumed, node] = this.parseOpeningBracket(input, start);
        return inlineResult(consumed, node);
      }
      case '{': {
        const [consumed, node] = this.parseMacro(input, start);
        return inlineResult(consumed, node);
      }
      case '<': {
        const [consumed, node] = this.parseTimestamp(input, start);
        return inlineResult(consumed, node);
      }
      case '\\': {
        const [consumed, node] = this.parseExplicitLineBreakOrLatexFragment(input, start);
        return inlineResult(consumed, node);
      }
      case '$': {
        const [consumed, node] = this.parseLatexFragment(input, start, 1);
        return inlineResult(consumed, node);
      }
      case '\n': {
        const [consumed, node] = this.parseLineBreak(input, start);
        return inlineResult(consumed, node);
      }
      case ':': {
        const [rewind, consumed, node] = this.parseAutoLink(input, start);
        return inlineResult(consumed, node, rewind);
      }
      default:
        return inlineResult(0, null);
    }
  }

  parseRawInline(input: string): OrgNode[] {
    const nodes: OrgNode[] = [];
    let previous = 0;
    let current = 0;
    while (current < input.length) {
      if (input[current] === '\n') {
        const [consumed, node] = this.parseLineBreak(input, current);
        if (current > previous) {
          nodes.push({ type: 'text', content: input.slice(previous, current), raw: true });
        }
        nodes.push(node);
        current += consumed;
        previous = current;
      } else {
        current += 1;
      }
    }
    if (previous < input.length) {
      nodes.push({ type: 'text', content: input.slice(previous), raw: true });
    }
    return nodes;
  }

  private parseLineBreak(input: string, start: number): [number, OrgNode] {
    let i = start;
    for (; i < input.length && input[i] === '\n'; i += 1) {
      // count consecutive newlines
    }
    const beforeLen = codePointLength(prevRune(input, start));
    const afterLen = codePointLength(nextRune(input, i));
    return [i - start, {
      type: 'linebreak',
      count: i - start,
      betweenMultibyteCharacters: beforeLen > 1 && afterLen > 1,
    }];
  }

  private parseInlineBlock(input: string, start: number): [number, number, OrgNode | null] {
    const prefix = input.slice(0, start);
    if (!(prefix.endsWith('src') && (start - 4 < 0 || isSpaceChar(input.codePointAt(start - 4)!)))) {
      return [0, 0, null];
    }
    const m = inlineBlockRegexp.exec(input.slice(start - 3));
    if (m) {
      const node: InlineBlockNode = {
        type: 'inline-block',
        name: 'src',
        parameters: `${m[1]} ${m[3] ?? ''}`.split(/\s+/).filter(Boolean),
        children: this.parseRawInline(m[4]),
      };
      return [3, m[0].length, node];
    }
    return [0, 0, null];
  }

  private parseInlineExportBlock(input: string, start: number): [number, OrgNode | null] {
    const m = inlineExportBlockRegexp.exec(input.slice(start));
    if (m) {
      const node: InlineBlockNode = {
        type: 'inline-block',
        name: 'export',
        parameters: [m[1]],
        children: this.parseRawInline(m[2]),
      };
      return [m[0].length, node];
    }
    return [0, null];
  }

  private parseExplicitLineBreakOrLatexFragment(
    input: string,
    start: number,
  ): [number, OrgNode | null] {
    if (start + 2 >= input.length) {
      return [0, null];
    }
    if (input[start + 1] === '\\' && start !== 0 && input[start - 1] !== '\n') {
      return this.parseExplicitLineBreak(input, start);
    }
    if (input[start + 1] === '(' || input[start + 1] === '[') {
      return this.parseLatexFragment(input, start, 2);
    }
    if (input.startsWith('\\begin{', start)) {
      return this.parseLatexEnvironment(input, start);
    }
    return [0, null];
  }

  private parseExplicitLineBreak(input: string, start: number): [number, OrgNode | null] {
    for (let i = start + 2; i < input.length && isSpaceChar(input.codePointAt(i)!); i += 1) {
      if (input[i] === '\n') {
        return [i + 1 - start, { type: 'explicit-linebreak' }];
      }
    }
    return [0, null];
  }

  private parseLatexEnvironment(input: string, start: number): [number, OrgNode | null] {
    const rest = input.slice(start);
    const match = latexFragmentRegexp.exec(rest);
    if (!match) {
      return [0, null];
    }
    const [, open, content, close] = match;
    if (open !== close) {
      return [0, null];
    }
    const openingPair = `\\begin{${open}}`;
    const closingPair = `\\end{${close}}`;
    const end = rest.indexOf(closingPair);
    if (end === -1) {
      return [0, null];
    }
    const node: LatexFragmentNode = {
      type: 'latex-fragment',
      opening: openingPair,
      closing: closingPair,
      children: this.parseRawInline(content),
    };
    return [end + closingPair.length, node];
  }

  private parseLatexFragment(input: string, start: number, pairLength: number): [number, OrgNode | null] {
    if (start + 2 >= input.length) {
      return [0, null];
    }
    if (pairLength === 1 && input.slice(start, start + 2) === '$$') {
      pairLength = 2;
    }
    const openingPair = input.slice(start, start + pairLength);
    const closingPair = latexFragmentPairs[openingPair];
    if (closingPair === undefined) {
      return [0, null];
    }
    const i = input.slice(start + pairLength).indexOf(closingPair);
    if (i !== -1) {
      const node: LatexFragmentNode = {
        type: 'latex-fragment',
        opening: openingPair,
        closing: closingPair,
        children: this.parseRawInline(input.slice(start + pairLength, start + pairLength + i)),
      };
      return [i + pairLength + pairLength, node];
    }
    return [0, null];
  }

  private parseSubOrSuperScript(input: string, start: number): [number, OrgNode | null] {
    const m = subScriptSuperScriptRegexp.exec(input.slice(start));
    if (m) {
      const node: EmphasisNode = {
        type: 'emphasis',
        kind: `${m[1]}{}` as EmphasisNode['kind'],
        children: [{ type: 'text', content: m[2] }],
      };
      return [m[2].length + 3, node];
    }
    return [0, null];
  }

  private parseSubScriptOrEmphasisOrInlineBlock(
    input: string,
    start: number,
  ): [number, number, OrgNode | null] {
    const [rewind, consumed, node] = this.parseInlineBlock(input, start);
    if (consumed !== 0) {
      return [rewind, consumed, node];
    }
    const [subConsumed, subNode] = this.parseSubOrSuperScript(input, start);
    if (subConsumed !== 0) {
      return [0, subConsumed, subNode];
    }
    const [emConsumed, emNode] = this.parseEmphasis(input, start, false);
    return [0, emConsumed, emNode];
  }

  private parseOpeningBracket(input: string, start: number): [number, OrgNode | null] {
    if (input.length - start >= 2 && input[start] === '[' && input[start + 1] === '[') {
      return this.parseRegularLink(input, start);
    }
    if (footnoteRegexp.test(input.slice(start))) {
      return this.parseFootnoteReference(input, start);
    }
    if (statisticsTokenRegexp.test(input.slice(start))) {
      return this.parseStatisticToken(input, start);
    }
    return [0, null];
  }

  private parseMacro(input: string, start: number): [number, OrgNode | null] {
    const m = macroRegexp.exec(input.slice(start));
    if (m) {
      const node: MacroNode = { type: 'macro', name: m[1], parameters: m[2].split(',') };
      return [m[0].length, node];
    }
    return [0, null];
  }

  private parseFootnoteReference(input: string, start: number): [number, OrgNode | null] {
    const m = footnoteRegexp.exec(input.slice(start));
    if (m) {
      const name = m[1];
      const definition = m[3];
      if (name === '' && (definition ?? '') === '') {
        return [0, null];
      }
      const link = {
        type: 'footnote-link' as const,
        name,
        definition: undefined as FootnoteDefinitionNode | undefined,
      };
      if (definition !== undefined && definition !== '') {
        link.definition = {
          type: 'footnote-definition',
          name,
          children: [{ type: 'paragraph', children: this.parseInline(definition) }],
          inline: true,
        };
      }
      return [m[0].length, link];
    }
    return [0, null];
  }

  private parseStatisticToken(input: string, start: number): [number, OrgNode | null] {
    const m = statisticsTokenRegexp.exec(input.slice(start));
    if (m) {
      const node: StatisticNode = { type: 'statistic', content: m[1] };
      return [m[1].length + 2, node];
    }
    return [0, null];
  }

  private autoLinkProtocol(input: string, start: number): string | null {
    let protocolStart = start - 1;
    for (; protocolStart > 0; protocolStart -= 1) {
      if (!isLetter(input[protocolStart])) {
        protocolStart += 1;
        break;
      }
    }
    const match = autolinkProtocols.exec(input.slice(protocolStart, start));
    return match ? match[1] : null;
  }

  private scanUrlEnd(input: string, start: number): number {
    let end = start;
    while (end < input.length && validURLCharacters.includes(input[end])) {
      end += 1;
    }
    return end;
  }

  private parseAutoLink(input: string, start: number): [number, number, OrgNode | null] {
    if (
      !this.autoLink ||
      start === 0 ||
      input.length - start < 3 ||
      input.slice(start, start + 3) !== '://'
    ) {
      return [0, 0, null];
    }
    const protocol = this.autoLinkProtocol(input, start);
    if (!protocol) {
      return [0, 0, null];
    }
    const end = this.scanUrlEnd(input, start);
    const path = input.slice(start, end);
    if (path === '://') {
      return [0, 0, null];
    }
    const node: LinkNode = {
      type: 'link',
      protocol,
      url: protocol + path,
      autoLink: true,
    };
    return [protocol.length, path.length + protocol.length, node];
  }

  private parseRegularLink(input: string, start: number): [number, OrgNode | null] {
    const rest = input.slice(start);
    if (rest.length < 3 || rest.slice(0, 2) !== '[[' || rest[2] === '[') {
      return [0, null];
    }
    const end = rest.indexOf(']]');
    if (end === -1) {
      return [0, null];
    }
    const rawLinkParts = rest.slice(2, end).split('][');
    let link = rawLinkParts[0];
    let description: OrgNode[] | undefined;
    if (rawLinkParts.length === 2) {
      description = this.parseInline(rawLinkParts[1]);
    }
    if (link.includes('\n')) {
      return [0, null];
    }
    const consumed = end + 2;
    let protocol = '';
    const colon = link.indexOf(':');
    if (colon !== -1) {
      protocol = link.slice(0, colon);
    }
    const node: LinkNode = {
      type: 'link',
      protocol,
      url: link,
      description,
    };
    return [consumed, node];
  }

  private parseTimestamp(input: string, start: number): [number, OrgNode | null] {
    const m = timestampRegexp.exec(input.slice(start));
    if (m) {
      const node: TimestampNode = { type: 'timestamp', content: m[0] };
      return [m[0].length, node];
    }
    return [0, null];
  }

  private findEmphasisEnd(input: string, start: number, marker: string): number {
    let consumedNewLines = 0;
    for (
      let i = start + 1;
      i < input.length && consumedNewLines <= this.maxEmphasisNewLines;
      i += 1
    ) {
      if (input[i] === '\n') {
        consumedNewLines += 1;
      }
      if (input[i] === marker && i !== start + 1 && hasValidPostAndBorderChars(input, i)) {
        return i;
      }
    }
    return -1;
  }

  private parseEmphasis(input: string, start: number, isRaw: boolean): [number, OrgNode | null] {
    const marker = input[start];
    if (!hasValidPreAndBorderChars(input, start)) {
      return [0, null];
    }
    const end = this.findEmphasisEnd(input, start, marker);
    if (end === -1) {
      return [0, null];
    }
    const inner = input.slice(start + 1, end);
    const node: EmphasisNode = {
      type: 'emphasis',
      kind: marker as EmphasisNode['kind'],
      children: isRaw ? this.parseRawInline(inner) : this.parseInline(inner),
    };
    return [end + 1 - start, node];
  }
}

/* ----------------------------- free helpers ----------------------------- */

function isListToken(t: Token): boolean {
  return t.kind === 'unorderedList' || t.kind === 'orderedList';
}

function listKind(t: Token): { main: string; kind: string } {
  const bullet = t.matches![2];
  let main: string;
  if (bullet === '*' || bullet === '+' || bullet === '-') {
    main = 'unordered';
  } else if (/^[A-Za-z0-9]/.test(bullet)) {
    main = 'ordered';
  } else {
    main = 'unordered';
  }
  if (descriptiveListItemRegexp.test(t.content)) {
    return { main, kind: 'descriptive' };
  }
  return { main, kind: main };
}

interface CellAlignment {
  align: ColumnInfo['align'];
  displayLength: number;
}

function cellAlignment(cell: string, columns: string[]): CellAlignment | null {
  if (!isSpecialRow(columns)) {
    return null;
  }
  const match = columnAlignAndLengthRegexp.exec(cell);
  if (!match) {
    return null;
  }
  let align: ColumnInfo['align'] = '';
  if (match[1] === 'l') {
    align = 'left';
  } else if (match[1] === 'c') {
    align = 'center';
  } else if (match[1] === 'r') {
    align = 'right';
  }
  return { align, displayLength: match[2] ? Number.parseInt(match[2], 10) : 0 };
}

type CellCategory = 'numeric' | 'non-numeric' | 'empty';

function cellCategory(cell: string): CellCategory {
  if (cell.trim() === '') {
    return 'empty';
  }
  return Number.isNaN(Number(cell)) ? 'non-numeric' : 'numeric';
}

function columnLength(rows: string[][], index: number): number {
  let length = 0;
  for (const columns of rows) {
    if (index < columns.length) {
      length = Math.max(length, Array.from(columns[index]).length);
    }
  }
  return length;
}

function columnAlignment(rows: string[][], index: number): CellAlignment {
  const result: CellAlignment = { align: '', displayLength: 0 };
  for (const columns of rows) {
    if (index >= columns.length) {
      continue;
    }
    const alignment = cellAlignment(columns[index], columns);
    if (alignment) {
      result.align = alignment.align || result.align;
      result.displayLength = alignment.displayLength || result.displayLength;
    }
  }
  return result;
}

function countColumnCategories(rows: string[][], index: number): { numeric: number; nonNumeric: number } {
  const counts: Record<CellCategory, number> = {
    numeric: 0,
    'non-numeric': 0,
    empty: 0,
  };
  for (const columns of rows) {
    if (index >= columns.length) {
      continue;
    }
    const cell = columns[index];
    const category = cellAlignment(cell, columns) ? 'empty' : cellCategory(cell);
    counts[category] += 1;
  }
  return { numeric: counts.numeric, nonNumeric: counts['non-numeric'] };
}

function analyzeColumn(rows: string[][], index: number): ColumnInfo {
  const alignment = columnAlignment(rows, index);
  const { numeric, nonNumeric } = countColumnCategories(rows, index);
  const align = alignment.align || (numeric >= nonNumeric ? 'right' : '');
  return {
    align,
    length: columnLength(rows, index),
    displayLength: alignment.displayLength,
  };
}

function getColumnInfos(rows: string[][]): ColumnInfo[] {
  let columnCount = 0;
  for (const columns of rows) {
    columnCount = Math.max(columnCount, columns.length);
  }
  return Array.from({ length: columnCount }, (_, index) => analyzeColumn(rows, index));
}

function isSpecialRow(rawColumns: string[]): boolean {
  return rawColumns.every((c) => columnAlignAndLengthRegexp.test(c) || c === '');
}

function parseKeywordToken(t: Token): KeywordNode {
  const k = t.matches![2];
  const v = t.matches![4] ?? '';
  return { type: 'keyword', key: k.toUpperCase(), value: v.trim() };
}

function splitFirst(input: string, sep: string): [string, string] | null {
  const idx = input.indexOf(sep);
  if (idx === -1) {
    return null;
  }
  return [input.slice(0, idx), input.slice(idx + sep.length)];
}

function parseHtmlAttributes(value: string): string[] {
  const attributes: string[] = [];
  const re = /(:[-\w]+)\s+("(?:[^"]*)"|[^\s]+)/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(value)) !== null) {
    attributes.push(m[1], m[2].replace(/^"|"$/g, ''));
  }
  return attributes;
}

/* ----------------------------- link kind ----------------------------- */

type LinkKind = 'image' | 'video' | 'regular';

function isRemoteProtocol(protocol: string): boolean {
  return protocol === 'file' || protocol === 'http' || protocol === 'https';
}

function mediaKind(extension: string): 'image' | 'video' | null {
  if (imageExtensionRegexp.test(extension)) {
    return 'image';
  }
  if (videoExtensionRegexp.test(extension)) {
    return 'video';
  }
  return null;
}

function kindFromDescription(descriptionText: string): LinkKind | null {
  if (!isRemoteProtocol(descriptionText.split(':')[0])) {
    return null;
  }
  return mediaKind(pathExt(descriptionText));
}

function kindFromUrl(link: LinkNode): LinkKind {
  if (link.protocol !== '' && !isRemoteProtocol(link.protocol)) {
    return 'regular';
  }
  return mediaKind(pathExt(link.url)) ?? 'regular';
}

export function linkKind(link: LinkNode, descriptionText: string): LinkKind {
  const fromDescription = kindFromDescription(descriptionText);
  if (fromDescription) {
    return fromDescription;
  }
  if (link.description !== undefined) {
    return 'regular';
  }
  return kindFromUrl(link);
}

function pathExt(p: string): string {
  const clean = p.split(/[?#]/)[0];
  const slash = clean.lastIndexOf('/');
  const base = slash === -1 ? clean : clean.slice(slash + 1);
  const dot = base.lastIndexOf('.');
  return dot === -1 ? '' : base.slice(dot);
}

export { parameterMap };
