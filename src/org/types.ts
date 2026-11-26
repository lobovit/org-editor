export type EmphasisKind = '/' | '*' | '+' | '~' | '=' | '_' | '_{}' | '^{}';

export interface TextNode {
  type: 'text';
  content: string;
  raw?: boolean;
}

export interface LineBreakNode {
  type: 'linebreak';
  count: number;
  betweenMultibyteCharacters: boolean;
}

export interface ExplicitLineBreakNode {
  type: 'explicit-linebreak';
}

export interface StatisticNode {
  type: 'statistic';
  content: string;
}

export interface TimestampNode {
  type: 'timestamp';
  content: string;
}

export interface EmphasisNode {
  type: 'emphasis';
  kind: EmphasisKind;
  children: OrgNode[];
}

export interface InlineBlockNode {
  type: 'inline-block';
  name: string;
  parameters: string[];
  children: OrgNode[];
}

export interface LatexFragmentNode {
  type: 'latex-fragment';
  opening: string;
  closing: string;
  children: OrgNode[];
}

export interface FootnoteLinkNode {
  type: 'footnote-link';
  name: string;
  definition?: FootnoteDefinitionNode;
}

export interface LinkNode {
  type: 'link';
  protocol: string;
  url: string;
  description?: OrgNode[];
  autoLink?: boolean;
}

export interface MacroNode {
  type: 'macro';
  name: string;
  parameters: string[];
}

export interface ParagraphNode {
  type: 'paragraph';
  children: OrgNode[];
}

export interface HorizontalRuleNode {
  type: 'horizontal-rule';
}

export interface PropertyDrawerNode {
  type: 'property-drawer';
  properties: [string, string][];
}

export interface HeadlineNode {
  type: 'headline';
  index: number;
  level: number;
  status: string;
  isComment: boolean;
  priority: string;
  properties?: PropertyDrawerNode;
  title: OrgNode[];
  tags: string[];
  children: OrgNode[];
}

export interface ListItemNode {
  type: 'list-item';
  bullet: string;
  status: string;
  value: string;
  children: OrgNode[];
}

export interface DescriptiveListItemNode {
  type: 'descriptive-list-item';
  bullet: string;
  status: string;
  term: OrgNode[];
  details: OrgNode[];
}

export interface ListNode {
  type: 'list';
  kind: 'ordered' | 'unordered' | 'descriptive';
  items: (ListItemNode | DescriptiveListItemNode)[];
}

export interface ColumnInfo {
  align: '' | 'left' | 'center' | 'right';
  length: number;
  displayLength: number;
}

export interface ColumnNode {
  children: OrgNode[];
  info: ColumnInfo;
}

export interface RowNode {
  columns: ColumnNode[];
  isSpecial: boolean;
}

export interface TableNode {
  type: 'table';
  rows: RowNode[];
  separatorIndices: number[];
  columnInfos: ColumnInfo[];
}

export interface BlockNode {
  type: 'block';
  name: string;
  parameters: string[];
  children: OrgNode[];
  result?: OrgNode;
}

export interface ResultNode {
  type: 'result';
  node: OrgNode;
}

export interface ExampleNode {
  type: 'example';
  children: OrgNode[];
}

export interface LatexBlockNode {
  type: 'latex-block';
  content: OrgNode[];
}

export interface KeywordNode {
  type: 'keyword';
  key: string;
  value: string;
}

export interface CommentNode {
  type: 'comment';
  content: string;
}

export interface DrawerNode {
  type: 'drawer';
  name: string;
  children: OrgNode[];
}

export interface FootnoteDefinitionNode {
  type: 'footnote-definition';
  name: string;
  children: OrgNode[];
  inline: boolean;
}

export interface IncludeNode {
  type: 'include';
  keyword: KeywordNode;
  resolve: () => OrgNode;
}

export interface NodeWithNameNode {
  type: 'node-with-name';
  name: string;
  node: OrgNode;
}

export interface Metadata {
  caption: OrgNode[][];
  htmlAttributes: string[][];
}

export interface NodeWithMetaNode {
  type: 'node-with-meta';
  node: OrgNode;
  meta: Metadata;
}

export type OrgNode =
  | TextNode
  | LineBreakNode
  | ExplicitLineBreakNode
  | StatisticNode
  | TimestampNode
  | EmphasisNode
  | InlineBlockNode
  | LatexFragmentNode
  | FootnoteLinkNode
  | LinkNode
  | MacroNode
  | ParagraphNode
  | HorizontalRuleNode
  | PropertyDrawerNode
  | HeadlineNode
  | ListItemNode
  | DescriptiveListItemNode
  | ListNode
  | TableNode
  | BlockNode
  | ResultNode
  | ExampleNode
  | LatexBlockNode
  | KeywordNode
  | CommentNode
  | DrawerNode
  | FootnoteDefinitionNode
  | IncludeNode
  | NodeWithNameNode
  | NodeWithMetaNode;

export interface OutlineSection {
  headline: HeadlineNode | null;
  parent: OutlineSection | null;
  children: OutlineSection[];
}

export interface Outline {
  root: OutlineSection;
  last: OutlineSection;
  count: number;
}

export type TokenKind =
  | 'nil'
  | 'headline'
  | 'endDrawer'
  | 'beginDrawer'
  | 'beginBlock'
  | 'endBlock'
  | 'result'
  | 'unorderedList'
  | 'orderedList'
  | 'tableSeparator'
  | 'tableRow'
  | 'horizontalRule'
  | 'keyword'
  | 'comment'
  | 'footnoteDefinition'
  | 'example'
  | 'beginLatexBlock'
  | 'endLatexBlock'
  | 'text';

export interface Token {
  kind: TokenKind;
  lvl: number;
  content: string;
  matches: RegExpMatchArray | null;
}

export const NIL_TOKEN: Token = { kind: 'nil', lvl: -1, content: '', matches: null };
