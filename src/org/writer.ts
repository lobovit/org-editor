import { Document, isRawTextBlock, linkKind, parameterMap } from './document';
import { replaceOrgEntities } from './entities';
import {
  BlockNode,
  ColumnNode,
  DescriptiveListItemNode,
  DrawerNode,
  EmphasisNode,
  ExampleNode,
  FootnoteDefinitionNode,
  FootnoteLinkNode,
  HeadlineNode,
  InlineBlockNode,
  KeywordNode,
  LatexBlockNode,
  LatexFragmentNode,
  LinkNode,
  ListNode,
  ListItemNode,
  MacroNode,
  NodeWithMetaNode,
  OrgNode,
  OutlineSection,
  ParagraphNode,
  PropertyDrawerNode,
} from './types';

export interface HighlightCodeBlockFn {
  (source: string, lang: string, inline: boolean, params: Record<string, string>): string;
}

export interface RenderOptions {
  topLevelHLevel?: number;
  includeToc?: boolean;
  highlightCodeBlock?: HighlightCodeBlockFn;
}

interface FootnotesState {
  mapping: Map<string, number>;
  list: (FootnoteDefinitionNode | null)[];
  unused: Map<string, FootnoteDefinitionNode>;
}

const emphasisTags: Record<string, [string, string]> = {
  '/': ['<em>', '</em>'],
  '*': ['<strong>', '</strong>'],
  '+': ['<del>', '</del>'],
  '~': ['<code>', '</code>'],
  '=': ['<code class="verbatim">', '</code>'],
  _: ['<span style="text-decoration: underline;">', '</span>'],
  '_{}': ['<sub>', '</sub>'],
  '^{}': ['<sup>', '</sup>'],
};

const listTags: Record<string, [string, string]> = {
  unordered: ['<ul>', '</ul>'],
  ordered: ['<ol>', '</ol>'],
  descriptive: ['<dl>', '</dl>'],
};

const listItemStatuses: Record<string, string> = {
  ' ': 'unchecked',
  '-': 'indeterminate',
  X: 'checked',
};

export function escapeHtml(input: string): string {
  return input
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function nodeText(nodes: OrgNode[] | undefined): string {
  if (!nodes) {
    return '';
  }
  return nodes.map((node) => singleNodeText(node)).join('');
}

function singleNodeText(node: OrgNode): string {
  switch (node.type) {
    case 'text':
      return node.content;
    case 'linebreak':
      return '\n'.repeat(node.count);
    case 'explicit-linebreak':
      return '';
    case 'statistic':
      return node.content;
    case 'timestamp':
      return node.content;
    case 'emphasis':
    case 'latex-fragment':
    case 'inline-block':
      return nodeText(node.children);
    case 'link':
      return node.description ? nodeText(node.description) : node.url;
    case 'macro':
      return '';
    case 'footnote-link':
      return '';
    case 'paragraph':
      return nodeText(node.children);
    default:
      if ('children' in node && Array.isArray((node as { children?: OrgNode[] }).children)) {
        return nodeText((node as { children: OrgNode[] }).children);
      }
      return '';
  }
}

function isImageOrVideoLink(node: OrgNode | undefined): boolean {
  if (!node || node.type !== 'link') {
    return false;
  }
  const kind = linkKind(node, node.description ? nodeText(node.description) : node.url);
  return kind === 'image' || kind === 'video';
}

export class HtmlWriter {
  private out: string[] = [];
  private doc!: Document;
  private htmlEscape = true;
  private footnotes: FootnotesState = { mapping: new Map(), list: [], unused: new Map() };
  private options: Required<Pick<RenderOptions, 'topLevelHLevel' | 'includeToc'>> & RenderOptions;
  private highlightCodeBlock: HighlightCodeBlockFn;

  constructor(options: RenderOptions = {}) {
    this.options = {
      topLevelHLevel: 2,
      includeToc: false,
      ...options,
    };
    this.highlightCodeBlock =
      options.highlightCodeBlock ??
      ((source, lang, inline) => {
        const escaped = escapeHtml(source);
        const cls = inline ? 'highlight-inline' : 'highlight';
        return `<div class="${cls}">\n<pre>\n${escaped}\n</pre>\n</div>`;
      });
  }

  render(doc: Document): string {
    this.bind(doc);
    this.before(doc);
    this.writeNodes(doc.nodes);
    this.after(doc);
    return this.out.join('');
  }

  bind(doc: Document): void {
    this.doc = doc;
    this.out = [];
    this.htmlEscape = true;
    this.footnotes = { mapping: new Map(), list: [], unused: new Map() };
  }

  toHtml(nodes: OrgNode[]): string {
    return this.writeNodesAsString(nodes);
  }

  private before(doc: Document): void {
    const title = doc.Get('TITLE');
    if (title && doc.GetOption('title') !== 'nil') {
      const titleHtml = this.writeNodesAsString(doc.parseInline(title));
      this.write(`<h1 class="title">${titleHtml}</h1>\n`);
    }
    if (this.options.includeToc && doc.GetOption('toc') !== 'nil') {
      const maxLvl = Number.parseInt(doc.GetOption('toc'), 10) || 0;
      this.writeOutline(doc, maxLvl);
    }
  }

  private after(doc: Document): void {
    this.writeFootnotes(doc);
  }

  private write(value: string): void {
    this.out.push(value);
  }

  private writeNodes(nodes: OrgNode[]): void {
    for (const node of nodes) {
      this.writeNode(node);
    }
  }

  private writeNodesAsString(nodes: OrgNode[]): string {
    const saved = this.out;
    this.out = [];
    this.writeNodes(nodes);
    const result = this.out.join('');
    this.out = saved;
    return result;
  }

  private writeNode(node: OrgNode): void {
    switch (node.type) {
      case 'text':
        this.writeText(node);
        break;
      case 'linebreak':
        if (this.doc.GetOption('ealb') === 'nil' || !node.betweenMultibyteCharacters) {
          this.write('\n'.repeat(node.count));
        }
        break;
      case 'explicit-linebreak':
        this.write('<br>\n');
        break;
      case 'statistic':
        this.write(`<code class="statistic">[${node.content}]</code>`);
        break;
      case 'timestamp':
        if (this.doc.GetOption('<') !== 'nil') {
          this.write(`<span class="timestamp">&lt;${escapeHtml(node.content.slice(1, -1))}&gt;</span>`);
        }
        break;
      case 'emphasis':
        this.writeEmphasis(node);
        break;
      case 'latex-fragment':
        this.writeLatexFragment(node);
        break;
      case 'inline-block':
        this.writeInlineBlock(node);
        break;
      case 'footnote-link':
        this.writeFootnoteLink(node);
        break;
      case 'link':
        this.writeRegularLink(node);
        break;
      case 'macro':
        this.writeMacro(node);
        break;
      case 'paragraph':
        this.writeParagraph(node);
        break;
      case 'horizontal-rule':
        this.write('<hr>\n');
        break;
      case 'headline':
        this.writeHeadline(node);
        break;
      case 'list':
        this.writeList(node);
        break;
      case 'list-item':
        this.writeListItem(node);
        break;
      case 'descriptive-list-item':
        this.writeDescriptiveListItem(node);
        break;
      case 'table':
        this.writeTable(node);
        break;
      case 'block':
        this.writeBlock(node);
        break;
      case 'result':
        this.writeNode(node.node);
        break;
      case 'example':
        this.writeExample(node);
        break;
      case 'latex-block':
        this.writeNodes(node.content);
        this.write('\n');
        break;
      case 'keyword':
        this.writeKeyword(node);
        break;
      case 'comment':
        break;
      case 'drawer':
        this.writeDrawer(node);
        break;
      case 'property-drawer':
        break;
      case 'footnote-definition':
        this.updateDefinition(node);
        break;
      case 'include':
        this.writeNode(node.resolve());
        break;
      case 'node-with-name':
        this.writeNode(node.node);
        break;
      case 'node-with-meta':
        this.writeNodeWithMeta(node);
        break;
      default:
        break;
    }
  }

  private writeText(node: Extract<OrgNode, { type: 'text' }>): void {
    if (!this.htmlEscape) {
      this.write(node.content);
    } else if (this.doc.GetOption('e') === 'nil' || node.raw) {
      this.write(escapeHtml(node.content));
    } else {
      this.write(escapeHtml(replaceOrgEntities(node.content)));
    }
  }

  private writeEmphasis(node: EmphasisNode): void {
    const tags = emphasisTags[node.kind];
    if (!tags) {
      this.write(escapeHtml(nodeText(node.children)));
      return;
    }
    this.write(tags[0]);
    this.writeNodes(node.children);
    this.write(tags[1]);
  }

  private writeLatexFragment(node: LatexFragmentNode): void {
    this.write(node.opening);
    this.writeNodes(node.children);
    this.write(node.closing);
  }

  private writeInlineBlock(node: InlineBlockNode): void {
    const content = this.blockContent(node.name.toUpperCase(), node.children);
    const name = node.name.toLowerCase();
    if (name === 'src') {
      const lang = (node.parameters[0] ?? 'text').toLowerCase();
      this.write(`<div class="src src-inline src-${escapeHtml(lang)}">\n`);
      this.write(this.highlightCodeBlock(content, lang, true, {}));
      this.write('</div>');
    } else if (name === 'export') {
      if ((node.parameters[0] ?? '').toLowerCase() === 'html') {
        this.write(content);
      }
    }
  }

  private writeFootnoteLink(node: FootnoteLinkNode): void {
    if (this.doc.GetOption('f') === 'nil') {
      return;
    }
    const i = this.addFootnote(node);
    const id = i + 1;
    this.write(
      `<sup class="footnote-reference"><a id="footnote-reference-${id}" href="#footnote-${id}">${id}</a></sup>`,
    );
  }

  private addFootnote(link: FootnoteLinkNode): number {
    const existing = link.name ? this.footnotes.mapping.get(link.name) : undefined;
    if (existing !== undefined && link.name !== '') {
      return existing;
    }
    if (link.name && this.footnotes.unused.has(link.name) && !link.definition) {
      link.definition = this.footnotes.unused.get(link.name)!;
      this.footnotes.unused.delete(link.name);
    }
    this.footnotes.list.push(link.definition ?? null);
    const i = this.footnotes.list.length - 1;
    if (link.name) {
      this.footnotes.mapping.set(link.name, i);
    }
    return i;
  }

  private updateDefinition(definition: FootnoteDefinitionNode): void {
    const i = this.footnotes.mapping.get(definition.name);
    if (i !== undefined) {
      this.footnotes.list[i] = definition;
    } else {
      this.footnotes.unused.set(definition.name, definition);
    }
  }

  private writeFootnotes(doc: Document): void {
    if (doc.GetOption('f') === 'nil' || this.footnotes.list.length === 0) {
      return;
    }
    this.write('<div class="footnotes">\n');
    this.write('<hr class="footnotes-separatator"/>\n');
    this.write('<div class="footnote-definitions">\n');
    for (let i = 0; i < this.footnotes.list.length; i += 1) {
      const definition = this.footnotes.list[i];
      const id = i + 1;
      if (!definition) {
        continue;
      }
      this.write('<div class="footnote-definition">\n');
      this.write(
        `<sup id="footnote-${id}"><a href="#footnote-reference-${id}">${id}</a></sup>`,
      );
      this.write('<div class="footnote-body">\n');
      this.writeNodes(definition.children);
      this.write('</div>\n</div>\n');
    }
    this.write('</div>\n</div>\n');
  }

  private applyLinkPrefix(prefix: string, link: LinkNode): string {
    const tag = link.url.slice(link.protocol.length + 1);
    if (prefix.includes('%s') || prefix.includes('%h')) {
      return escapeHtml(prefix.replace(/%s/g, tag).replace(/%h/g, encodeURIComponent(tag)));
    }
    return escapeHtml(prefix) + tag;
  }

  private resolveLinkUrl(link: LinkNode): string {
    let url = escapeHtml(link.url);
    if (link.protocol === 'file') {
      url = url.slice('file:'.length);
    }
    const isRelative = link.protocol === 'file' || link.protocol === '';
    if (isRelative && url.endsWith('.org')) {
      url = `${url.slice(0, -'.org'.length)}.html`;
    }
    const protocolPrefix = this.doc.links[link.protocol];
    if (protocolPrefix) {
      return this.applyLinkPrefix(protocolPrefix, link);
    }
    const urlPrefix = this.doc.links[link.url];
    if (urlPrefix) {
      return escapeHtml(urlPrefix.replace(/%s/g, '').replace(/%h/g, ''));
    }
    return url;
  }

  private writeImageLink(url: string, link: LinkNode, descriptionText: string): void {
    if (!link.description) {
      this.write(`<img src="${url}" alt="${url}" title="${url}" />`);
      return;
    }
    const description = escapeHtml(descriptionText.replace(/^file:/, ''));
    this.write(`<a href="${url}"><img src="${description}" alt="${description}" /></a>`);
  }

  private writeVideoLink(url: string, link: LinkNode, descriptionText: string): void {
    if (!link.description) {
      this.write(`<video src="${url}" title="${url}">${url}</video>`);
      return;
    }
    const description = escapeHtml(descriptionText.replace(/^file:/, ''));
    this.write(`<a href="${url}"><video src="${description}" title="${description}"></video></a>`);
  }

  private writeAnchorLink(url: string, link: LinkNode): void {
    const description = link.description ? this.writeNodesAsString(link.description) : url;
    this.write(`<a href="${url}">${description}</a>`);
  }

  private writeRegularLink(link: LinkNode): void {
    const url = this.resolveLinkUrl(link);
    const descriptionText = link.description ? nodeText(link.description) : link.url;
    const kind = linkKind(link, descriptionText);
    if (kind === 'image') {
      this.writeImageLink(url, link, descriptionText);
    } else if (kind === 'video') {
      this.writeVideoLink(url, link, descriptionText);
    } else {
      this.writeAnchorLink(url, link);
    }
  }

  private writeMacro(node: MacroNode): void {
    let macro = this.doc.macros[node.name];
    if (!macro) {
      return;
    }
    node.parameters.forEach((param, i) => {
      macro = macro!.split(`$${i + 1}`).join(param);
    });
    this.writeNodes(this.doc.parseInline(macro));
  }

  private writeParagraph(node: ParagraphNode): void {
    if (node.children.length === 0) {
      return;
    }
    this.write('<p>');
    this.writeNodes(node.children);
    this.write('</p>\n');
  }

  private headlineId(headline: HeadlineNode): string {
    const customId = headline.properties?.properties.find(([k]) => k === 'CUSTOM_ID');
    if (customId) {
      return customId[1];
    }
    return `headline-${headline.index}`;
  }

  private writeHeadline(headline: HeadlineNode): void {
    if (this.doc.isHeadlineExcluded(headline)) {
      return;
    }
    const level = headline.level - 1 + this.options.topLevelHLevel;
    const id = this.headlineId(headline);
    this.write(`<div id="outline-container-${id}" class="outline-${level}">\n`);
    this.write(`<h${level} id="${id}">\n`);
    if (this.doc.GetOption('todo') !== 'nil' && headline.status) {
      this.write(`<span class="todo status-${headline.status.toLowerCase()}">${escapeHtml(headline.status)}</span>\n`);
    }
    if (this.doc.GetOption('pri') !== 'nil' && headline.priority) {
      this.write(
        `<span class="priority priority-${headline.priority.toLowerCase()}">[${escapeHtml(headline.priority)}]</span>\n`,
      );
    }
    this.writeNodes(headline.title);
    if (this.doc.GetOption('tags') !== 'nil' && headline.tags.length !== 0) {
      const tags = headline.tags
        .map((tag) => `<span class="tag-${tag.toLowerCase()}">${escapeHtml(tag)}</span>`)
        .join('&#xa0;');
      this.write('&#xa0;&#xa0;&#xa0;');
      this.write(`<span class="tags">${tags}</span>`);
    }
    this.write(`\n</h${level}>\n`);
    const content = this.writeNodesAsString(headline.children);
    if (content !== '') {
      this.write(`<div id="outline-text-${id}" class="outline-text-${level}">\n${content}</div>\n`);
    }
    this.write('</div>\n');
  }

  private writeList(list: ListNode): void {
    const tags = listTags[list.kind] ?? listTags.unordered;
    this.write(`${tags[0]}\n`);
    this.writeNodes(list.items);
    this.write(`${tags[1]}\n`);
  }

  private writeListItem(item: ListItemNode): void {
    let attributes = '';
    if (item.value) {
      attributes += ` value="${escapeHtml(item.value)}"`;
    }
    if (item.status) {
      attributes += ` class="${listItemStatuses[item.status]}"`;
    }
    this.write(`<li${attributes}>`);
    this.writeListItemContent(item.children);
    this.write('</li>\n');
  }

  private writeDescriptiveListItem(item: DescriptiveListItemNode): void {
    if (item.status) {
      this.write(`<dt class="${listItemStatuses[item.status]}">\n`);
    } else {
      this.write('<dt>\n');
    }
    if (item.term.length !== 0) {
      this.writeNodes(item.term);
    } else {
      this.write('?');
    }
    this.write('\n</dt>\n');
    this.write('<dd>');
    this.writeListItemContent(item.details);
    this.write('</dd>\n');
  }

  private writeListItemContent(children: OrgNode[]): void {
    const allParagraphs = children.every((c) => c.type === 'paragraph');
    if (allParagraphs) {
      children.forEach((c, i) => {
        const out = this.writeNodesAsString((c as ParagraphNode).children);
        if (i !== 0 && out !== '') {
          this.write('\n');
        }
        this.write(out);
      });
    } else {
      this.write('\n');
      this.writeNodes(children);
    }
  }

  private writeTable(table: Extract<OrgNode, { type: 'table' }>): void {
    this.write('<table>\n');
    let inHead =
      table.separatorIndices.length > 0 &&
      table.separatorIndices[0] !== table.rows.length - 1 &&
      (table.separatorIndices[0] !== 0 ||
        (table.separatorIndices.length > 1 &&
          table.separatorIndices[table.separatorIndices.length - 1] !== table.rows.length - 1));
    if (inHead) {
      this.write('<thead>\n');
    } else {
      this.write('<tbody>\n');
    }
    table.rows.forEach((row, i) => {
      if (row.columns.length === 0 && i !== 0 && i !== table.rows.length - 1) {
        if (inHead) {
          this.write('</thead>\n<tbody>\n');
          inHead = false;
        } else {
          this.write('</tbody>\n<tbody>\n');
        }
        return;
      }
      if (row.isSpecial) {
        return;
      }
      this.writeTableColumns(row.columns, inHead ? 'th' : 'td');
    });
    this.write('</tbody>\n</table>\n');
  }

  private writeTableColumns(columns: ColumnNode[], tag: 'th' | 'td'): void {
    this.write('<tr>\n');
    for (const column of columns) {
      if (column.info.align === '') {
        this.write(`<${tag}>`);
      } else {
        this.write(`<${tag} class="align-${column.info.align}">`);
      }
      this.writeNodes(column.children);
      this.write(`</${tag}>\n`);
    }
    this.write('</tr>\n');
  }

  private blockContent(name: string, children: OrgNode[]): string {
    if (isRawTextBlock(name)) {
      const savedEscape = this.htmlEscape;
      this.htmlEscape = false;
      let out = this.writeNodesAsString(children);
      this.htmlEscape = savedEscape;
      out = out.replace(/^[\r\n]+/, '').replace(/\s+$/, '');
      return out;
    }
    return this.writeNodesAsString(children);
  }

  private writeBlock(block: BlockNode): void {
    const content = this.blockContent(block.name, block.children);
    const params = parameterMap(block.parameters);
    this.writeBlockContent(block, content, params);
    if (block.result && params[':exports'] !== 'code' && params[':exports'] !== 'none') {
      this.writeNode(block.result);
    }
  }

  private writeBlockContent(
    block: BlockNode,
    content: string,
    params: Record<string, string>,
  ): void {
    switch (block.name) {
      case 'SRC':
        this.writeSrcBlock(block, content, params);
        break;
      case 'EXAMPLE':
        this.write(`<pre class="example">\n${escapeHtml(content)}\n</pre>\n`);
        break;
      case 'EXPORT':
        if (this.isHtmlExport(block)) {
          this.write(`${content}\n`);
        }
        break;
      case 'QUOTE':
        this.write(`<blockquote>\n${content}</blockquote>\n`);
        break;
      case 'CENTER':
        this.write(
          '<div class="center-block" style="text-align: center; margin-left: auto; margin-right: auto;">\n',
        );
        this.write(`${content}</div>\n`);
        break;
      default:
        this.write(`<div class="${block.name.toLowerCase()}-block">\n`);
        this.write(`${content}</div>\n`);
        break;
    }
  }

  private writeSrcBlock(block: BlockNode, content: string, params: Record<string, string>): void {
    if (params[':exports'] === 'results' || params[':exports'] === 'none') {
      return;
    }
    const lang = block.parameters.length >= 1 ? block.parameters[0].toLowerCase() : 'text';
    if (lang === 'mermaid') {
      this.write(
        `<div class="diagram diagram--mermaid"><pre class="mermaid">${escapeHtml(content)}</pre></div>\n`,
      );
      return;
    }
    const body =
      params[':noweb'] === 'strip-export' ? content.replace(/<<[^>]+>>/g, '') : content;
    this.write(`<div class="src src-${escapeHtml(lang)}">\n`);
    this.write(this.highlightCodeBlock(body, lang, false, params));
    this.write('\n</div>\n');
  }

  private isHtmlExport(block: BlockNode): boolean {
    return block.parameters.length >= 1 && block.parameters[0].toLowerCase() === 'html';
  }

  private writeExample(example: ExampleNode): void {
    this.write('<pre class="example">\n');
    for (const child of example.children) {
      this.writeNode(child);
      this.write('\n');
    }
    this.write('</pre>\n');
  }

  private writeKeyword(keyword: KeywordNode): void {
    if (keyword.key === 'HTML') {
      this.write(`${keyword.value}\n`);
    } else if (keyword.key === 'TOC') {
      const m = /headlines\s+(\d+)/.exec(keyword.value);
      if (m) {
        this.writeOutline(this.doc, Number.parseInt(m[1], 10));
      }
    }
  }

  private writeDrawer(drawer: DrawerNode): void {
    this.writeNodes(drawer.children);
  }

  private writeNodeWithMeta(node: NodeWithMetaNode): void {
    let out = this.writeNodesAsString([node.node]);
    if (node.node.type === 'paragraph') {
      const paragraph = node.node as ParagraphNode;
      if (paragraph.children.length === 1 && isImageOrVideoLink(paragraph.children[0])) {
        out = this.writeNodesAsString(paragraph.children);
      }
    }
    for (const attributes of node.meta.htmlAttributes) {
      out = this.withHtmlAttributes(out, attributes);
    }
    if (node.meta.caption.length !== 0) {
      const caption = node.meta.caption
        .map((captionNodes) => this.writeNodesAsString(captionNodes))
        .join(' ');
      out = `<figure>\n${out}<figcaption>\n${caption}\n</figcaption>\n</figure>\n`;
    }
    this.write(out);
  }

  private withHtmlAttributes(input: string, kvs: string[]): string {
    if (kvs.length % 2 !== 0) {
      return input;
    }
    return input.replace(
      /^(\s*)<([a-zA-Z][\w-]*)([^>]*?)(\/?)>/,
      (_m, ws: string, tag: string, attrs: string, selfClose: string) => {
        let attrString = attrs;
        for (let i = 0; i < kvs.length - 1; i += 2) {
          const key = kvs[i].replace(/^:/, '');
          const value = kvs[i + 1];
          const lowerKey = key.toLowerCase();
          const re = new RegExp(`(\\s${lowerKey}\\s*=\\s*")([^"]*)(")`, 'i');
          if (re.test(attrString)) {
            if (lowerKey === 'class' || lowerKey === 'style') {
              attrString = attrString.replace(re, `$1$2 ${value}$3`);
            } else {
              attrString = attrString.replace(re, `$1${value}$3`);
            }
          } else {
            attrString += ` ${key}="${value}"`;
          }
        }
        return `${ws}<${tag}${attrString}${selfClose}>`;
      },
    );
  }

  private writeOutline(doc: Document, maxLvl: number): void {
    if (doc.outline.root.children.length === 0) {
      return;
    }
    this.write('<nav>\n<ul>\n');
    for (const section of doc.outline.root.children) {
      this.writeSection(section, maxLvl);
    }
    this.write('</ul>\n</nav>\n');
  }

  private writeSection(section: OutlineSection, maxLvl: number): void {
    const headline = section.headline;
    if (!headline) {
      return;
    }
    if ((maxLvl !== 0 && headline.level > maxLvl) || this.doc.isHeadlineExcluded(headline)) {
      return;
    }
    this.write('<li>');
    const title = this.writeNodesAsString(headline.title).replace(/<\/?a[^>]*>/g, '');
    this.write(`<a href="#${this.headlineId(headline)}">${title}</a>\n`);
    const hasChildren = section.children.some(
      (child) => maxLvl === 0 || (child.headline ? child.headline.level <= maxLvl : false),
    );
    if (hasChildren) {
      this.write('<ul>\n');
      for (const child of section.children) {
        this.writeSection(child, maxLvl);
      }
      this.write('</ul>\n');
    }
    this.write('</li>\n');
  }
}
