import { computed, reactive, watch } from 'vue';
import { renderOrg, nodeText } from '../org';
import type { HeadlineNode, OrgNode, OutlineSection } from '../org';
import { welcomeEn, welcomePt } from '../data/welcome';
import { cheatsheetEn, cheatsheetPt } from '../data/cheatsheet';
import { isLocale, setLocale, t } from '../i18n';
import type { Locale } from '../i18n';

export interface OrgFile {
  id: string;
  name: string;
  content: string;
  createdAt: number;
  updatedAt: number;
}

export interface Settings {
  theme: 'light' | 'dark';
  language: Locale;
  showExplorer: boolean;
  showSideBar: boolean;
  showPreview: boolean;
  scrollSync: boolean;
  fontSize: number;
  lineNumbers: boolean;
  focusMode: boolean;
  wordWrap: boolean;
}

interface WorkspaceData {
  files: OrgFile[];
  currentId: string;
  settings: Settings;
}

export interface TocItem {
  id: string;
  level: number;
  text: string;
  index: number;
}

export interface Stats {
  chars: number;
  words: number;
  lines: number;
  headlines: number;
  todos: number;
  done: number;
  readMinutes: number;
}

const STORAGE_KEY = 'orgedit.workspace.v1';

const defaultSettings: Settings = {
  theme: 'light',
  language: 'en',
  showExplorer: false,
  showSideBar: false,
  showPreview: true,
  scrollSync: true,
  fontSize: 15,
  lineNumbers: true,
  focusMode: false,
  wordWrap: true,
};

const sampleNames: Record<Locale, { welcome: string; cheatsheet: string }> = {
  en: { welcome: 'Welcome.org', cheatsheet: 'Cheatsheet.org' },
  pt: { welcome: 'Bem-vindo.org', cheatsheet: 'Cheat sheet.org' },
};

function detectLanguage(): Locale {
  if (typeof navigator !== 'undefined' && navigator.language.toLowerCase().startsWith('pt')) {
    return 'pt';
  }
  return 'en';
}

function defaultFileName(): string {
  return t('default.fileName');
}

function defaultContent(): string {
  return t('default.content');
}

function uid(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return crypto.randomUUID();
  }
  return `f-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`;
}

export function makeFile(name: string, content: string): OrgFile {
  const now = Date.now();
  return { id: uid(), name, content, createdAt: now, updatedAt: now };
}

function initialWorkspace(language: Locale = detectLanguage()): WorkspaceData {
  const welcome = makeFile(
    sampleNames[language].welcome,
    language === 'pt' ? welcomePt : welcomeEn,
  );
  const cheatsheet = makeFile(
    sampleNames[language].cheatsheet,
    language === 'pt' ? cheatsheetPt : cheatsheetEn,
  );
  return {
    files: [welcome, cheatsheet],
    currentId: welcome.id,
    settings: { ...defaultSettings, language },
  };
}

function loadWorkspace(): WorkspaceData {
  if (typeof localStorage === 'undefined') {
    return initialWorkspace();
  }
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return initialWorkspace();
    }
    const parsed = JSON.parse(raw) as Partial<WorkspaceData>;
    const parsedSettings = parsed.settings ?? defaultSettings;
    const language = isLocale(parsedSettings.language)
      ? parsedSettings.language
      : detectLanguage();
    if (!parsed || !Array.isArray(parsed.files) || parsed.files.length === 0) {
      return initialWorkspace(language);
    }
    const files = parsed.files
      .filter((f): f is OrgFile => !!f && typeof f.id === 'string' && typeof f.content === 'string')
      .map((f) => ({
        id: f.id,
        name: typeof f.name === 'string' ? f.name : 'Untitled.org',
        content: f.content,
        createdAt: typeof f.createdAt === 'number' ? f.createdAt : Date.now(),
        updatedAt: typeof f.updatedAt === 'number' ? f.updatedAt : Date.now(),
      }));
    if (files.length === 0) {
      return initialWorkspace(language);
    }
    const currentId = files.some((f) => f.id === parsed.currentId) ? parsed.currentId! : files[0].id;
    return {
      files,
      currentId,
      settings: { ...defaultSettings, ...parsedSettings, language },
    };
  } catch {
    return initialWorkspace();
  }
}

export const workspace = reactive<WorkspaceData>(loadWorkspace());

let saveTimer: ReturnType<typeof setTimeout> | undefined;

export function persist(): void {
  if (typeof localStorage === 'undefined') {
    return;
  }
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(workspace));
  } catch {
    // Storage may be full or unavailable; ignore.
  }
}

function schedulePersist(): void {
  if (saveTimer) {
    clearTimeout(saveTimer);
  }
  saveTimer = setTimeout(persist, 250);
}

watch(workspace, schedulePersist, { deep: true });

export const currentFile = computed<OrgFile>(
  () => workspace.files.find((f) => f.id === workspace.currentId) ?? workspace.files[0],
);

export const parsed = computed(() => renderOrg(currentFile.value.content));

export const currentHtml = computed(() => parsed.value.html);

export const outline = computed<TocItem[]>(() => {
  const items: TocItem[] = [];
  const walk = (section: OutlineSection): void => {
    for (const child of section.children) {
      const headline = child.headline;
      if (!headline) {
        continue;
      }
      items.push({
        id: headlineId(headline),
        level: headline.level,
        text: nodeText(headline.title).trim() || t('toc.untitled'),
        index: headline.index,
      });
      walk(child);
    }
  };
  walk(parsed.value.doc.outline.root);
  return items;
});

interface TaskCounts {
  headlines: number;
  todos: number;
  done: number;
}

function recordTaskStatus(counts: TaskCounts, status: string, doneMarker: string): void {
  if (!status) {
    return;
  }
  if (status === doneMarker) {
    counts.done += 1;
  } else {
    counts.todos += 1;
  }
}

function countHeadlineTasks(headline: HeadlineNode, counts: TaskCounts): void {
  counts.headlines += 1;
  recordTaskStatus(counts, headline.status, 'DONE');
  countTasks(headline.children, counts);
}

function countListTasks(list: Extract<OrgNode, { type: 'list' }>, counts: TaskCounts): void {
  for (const item of list.items) {
    recordTaskStatus(counts, item.status, 'X');
    countTasks(item.type === 'descriptive-list-item' ? item.details : item.children, counts);
  }
}

function countTableTasks(table: Extract<OrgNode, { type: 'table' }>, counts: TaskCounts): void {
  for (const row of table.rows) {
    for (const column of row.columns) {
      countTasks(column.children, counts);
    }
  }
}

function countTasks(nodes: OrgNode[], counts: TaskCounts): void {
  for (const node of nodes) {
    switch (node.type) {
      case 'headline':
        countHeadlineTasks(node, counts);
        break;
      case 'list':
        countListTasks(node, counts);
        break;
      case 'block':
      case 'drawer':
      case 'footnote-definition':
        countTasks(node.children, counts);
        break;
      case 'node-with-name':
      case 'node-with-meta':
        countTasks([node.node], counts);
        break;
      case 'table':
        countTableTasks(node, counts);
        break;
      default:
        break;
    }
  }
}

export const stats = computed<Stats>(() => {
  const content = currentFile.value.content;
  const lines = content === '' ? 0 : content.split(/\r?\n/).length;
  const words = content.trim() === '' ? 0 : content.trim().split(/\s+/).length;
  const chars = content.length;
  const counts: TaskCounts = { headlines: 0, todos: 0, done: 0 };
  countTasks(parsed.value.doc.nodes, counts);
  return {
    chars,
    words,
    lines,
    headlines: counts.headlines,
    todos: counts.todos,
    done: counts.done,
    readMinutes: Math.max(1, Math.round(words / 200)),
  };
});

export function headlineId(headline: HeadlineNode): string {
  const custom = headline.properties?.properties.find(([k]) => k === 'CUSTOM_ID');
  return custom ? custom[1] : `headline-${headline.index}`;
}

export function selectFile(id: string): void {
  if (workspace.files.some((f) => f.id === id)) {
    workspace.currentId = id;
  }
}

export function addFile(name = defaultFileName(), content = defaultContent()): OrgFile {
  const file = makeFile(uniqueName(name), content);
  workspace.files.unshift(file);
  workspace.currentId = file.id;
  return file;
}

export function importFile(name: string, content: string): OrgFile {
  return addFile(name, content);
}

export function deleteFile(id: string): void {
  const index = workspace.files.findIndex((f) => f.id === id);
  if (index === -1) {
    return;
  }
  workspace.files.splice(index, 1);
  if (workspace.files.length === 0) {
    const file = makeFile(defaultFileName(), defaultContent());
    workspace.files.push(file);
    workspace.currentId = file.id;
  } else if (workspace.currentId === id) {
    const next = workspace.files[Math.min(index, workspace.files.length - 1)];
    workspace.currentId = next.id;
  }
}

export function renameFile(id: string, name: string): void {
  const file = workspace.files.find((f) => f.id === id);
  const trimmed = name.trim();
  if (file && trimmed) {
    file.name = trimmed;
    file.updatedAt = Date.now();
  }
}

export function duplicateFile(id: string): OrgFile | null {
  const file = workspace.files.find((f) => f.id === id);
  if (!file) {
    return null;
  }
  const suffix = t('default.copySuffix');
  const copy = makeFile(
    uniqueName(file.name.replace(/(\.org)?$/i, suffix)),
    file.content,
  );
  const index = workspace.files.findIndex((f) => f.id === id);
  workspace.files.splice(index + 1, 0, copy);
  workspace.currentId = copy.id;
  return copy;
}

export function updateContent(content: string): void {
  const file = currentFile.value;
  if (file && file.content !== content) {
    file.content = content;
    file.updatedAt = Date.now();
  }
}

function uniqueName(name: string): string {
  let candidate = name.trim() || defaultFileName();
  if (!/\.org$/i.test(candidate) && !/\.[a-z0-9]+$/i.test(candidate)) {
    candidate = `${candidate}.org`;
  }
  if (!workspace.files.some((f) => f.name === candidate)) {
    return candidate;
  }
  const base = candidate.replace(/\.org$/i, '');
  let i = 2;
  while (workspace.files.some((f) => f.name === `${base} ${i}.org`)) {
    i += 1;
  }
  return `${base} ${i}.org`;
}

export function setTheme(theme: 'light' | 'dark'): void {
  workspace.settings.theme = theme;
}

export function toggleTheme(): void {
  workspace.settings.theme = workspace.settings.theme === 'dark' ? 'light' : 'dark';
}

export function toggleSetting(key: 'showExplorer' | 'showSideBar' | 'showPreview' | 'scrollSync' | 'lineNumbers' | 'focusMode' | 'wordWrap'): void {
  workspace.settings[key] = !workspace.settings[key];
}

export function setSetting<K extends keyof Settings>(key: K, value: Settings[K]): void {
  workspace.settings[key] = value;
}

export function setLanguage(language: Locale): void {
  workspace.settings.language = language;
  setLocale(language);
}

export function resetWorkspace(): void {
  const fresh = initialWorkspace(workspace.settings.language);
  workspace.files = fresh.files;
  workspace.currentId = fresh.currentId;
  persist();
}
