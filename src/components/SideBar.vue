<script setup lang="ts">
import { computed, nextTick, ref } from 'vue';
import Icon from './Icon.vue';
import { t } from '../i18n';
import type { MessageKey } from '../i18n';
import {
  addFile,
  currentFile,
  deleteFile,
  duplicateFile,
  importFile,
  outline,
  resetWorkspace,
  setLanguage,
  setSetting,
  stats,
  toggleSetting,
  toggleTheme,
  workspace,
} from '../store/workspace';
import type { BooleanSettingKey } from '../store/workspace';
import { copyHtml, exportHtml, exportOrg, exportPdf, readFileAsText } from '../export';
import { orgExamples } from '../data/examples';
import type { OrgExample } from '../data/examples';
import { notify, openAbout } from '../store/ui';

type TabId = 'settings' | 'examples' | 'document' | 'help';

const tabs: { id: TabId; icon: string; labelKey: MessageKey }[] = [
  { id: 'settings', icon: 'settings', labelKey: 'sidebar.settings' },
  { id: 'examples', icon: 'book', labelKey: 'sidebar.examples' },
  { id: 'document', icon: 'file', labelKey: 'sidebar.document' },
  { id: 'help', icon: 'help', labelKey: 'sidebar.help' },
];

const booleanSettings: { key: BooleanSettingKey; labelKey: MessageKey; descKey: MessageKey }[] = [
  { key: 'showPreview', labelKey: 'settings.showPreview', descKey: 'settings.showPreviewDesc' },
  { key: 'showExplorer', labelKey: 'settings.showExplorer', descKey: 'settings.showExplorerDesc' },
  { key: 'lineNumbers', labelKey: 'settings.lineNumbers', descKey: 'settings.lineNumbersDesc' },
  { key: 'focusMode', labelKey: 'settings.focusMode', descKey: 'settings.focusModeDesc' },
  { key: 'wordWrap', labelKey: 'settings.wordWrap', descKey: 'settings.wordWrapDesc' },
  { key: 'scrollSync', labelKey: 'settings.scrollSync', descKey: 'settings.scrollSyncDesc' },
];

const accessibilitySettings: {
  key: BooleanSettingKey;
  labelKey: MessageKey;
  descKey: MessageKey;
}[] = [
  {
    key: 'highContrast',
    labelKey: 'settings.highContrast',
    descKey: 'settings.highContrastDesc',
  },
  {
    key: 'reduceMotion',
    labelKey: 'settings.reduceMotion',
    descKey: 'settings.reduceMotionDesc',
  },
  {
    key: 'underlineLinks',
    labelKey: 'settings.underlineLinks',
    descKey: 'settings.underlineLinksDesc',
  },
  {
    key: 'comfortableSpacing',
    labelKey: 'settings.comfortableSpacing',
    descKey: 'settings.comfortableSpacingDesc',
  },
];

const active = ref<TabId>('settings');
const settings = workspace.settings;
const fileInput = ref<HTMLInputElement | null>(null);

const progress = computed(() => {
  const total = stats.value.todos + stats.value.done;
  return total === 0 ? 0 : Math.round((stats.value.done / total) * 100);
});

function onFontSize(event: Event): void {
  setSetting('fontSize', Number((event.target as HTMLInputElement).value));
}

function moveTab(delta: number): void {
  const index = tabs.findIndex((tab) => tab.id === active.value);
  const next = tabs[(index + delta + tabs.length) % tabs.length];
  active.value = next.id;
  nextTick(() => document.getElementById(`tab-${next.id}`)?.focus());
}

function openImport(): void {
  fileInput.value?.click();
}

async function onImport(event: Event): Promise<void> {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  if (file) {
    try {
      const text = await readFileAsText(file);
      importFile(file.name, text);
      notify(t('notify.imported', { name: file.name }), 'success');
    } catch {
      notify(t('notify.importError'), 'error');
    }
  }
  input.value = '';
}

async function goTo(id: string): Promise<void> {
  if (!workspace.settings.showPreview) {
    workspace.settings.showPreview = true;
    await nextTick();
    setTimeout(() => scrollToHeadline(id), 40);
  } else {
    scrollToHeadline(id);
  }
}

function scrollToHeadline(id: string): void {
  const el = document.querySelector(`.org-preview [id="${id.replace(/"/g, '\\"')}"]`);
  (el as HTMLElement | null)?.scrollIntoView({
    behavior: workspace.settings.reduceMotion ? 'auto' : 'smooth',
    block: 'start',
  });
}

async function copy(): Promise<void> {
  try {
    await copyHtml(currentFile.value);
    notify(t('notify.copied'), 'success');
  } catch {
    notify(t('notify.copyError'), 'error');
  }
}

async function pdf(): Promise<void> {
  await exportPdf(currentFile.value);
  notify(t('notify.pdf'), 'info');
}

function createFromExample(example: OrgExample): void {
  const file = addFile(example.fileName, example.content);
  notify(t('notify.exampleCreated', { name: file.name }), 'success');
}

function removeCurrent(): void {
  if (window.confirm(t('settings.deleteCurrentConfirm', { name: currentFile.value.name }))) {
    deleteFile(currentFile.value.id);
  }
}

function reset(): void {
  if (window.confirm(t('settings.resetConfirm'))) {
    resetWorkspace();
    notify(t('notify.reset'), 'success');
  }
}
</script>

<template>
  <aside class="sidebar" data-testid="sidebar">
    <div class="sidebar__tabs" role="tablist" :aria-label="t('sidebar.tabs')">
      <button
        v-for="tab in tabs"
        :key="tab.id"
        :id="`tab-${tab.id}`"
        class="sidebar__tab"
        role="tab"
        :class="{ 'is-active': active === tab.id }"
        :aria-selected="active === tab.id"
        aria-controls="sidebar-panel"
        :tabindex="active === tab.id ? 0 : -1"
        :title="t(tab.labelKey)"
        :data-testid="`tab-${tab.id}`"
        @click="active = tab.id"
        @keydown.left.prevent="moveTab(-1)"
        @keydown.right.prevent="moveTab(1)"
      >
        <Icon :name="tab.icon" :size="17" />
        <span>{{ t(tab.labelKey) }}</span>
      </button>
    </div>

    <div
      class="sidebar__content"
      id="sidebar-panel"
      role="tabpanel"
      :aria-labelledby="`tab-${active}`"
      tabindex="0"
    >
      <template v-if="active === 'settings'">
        <section class="panel">
          <h3 class="panel__title">{{ t('settings.appearance') }}</h3>
          <div class="segmented">
            <button
              :class="{ 'is-active': settings.theme === 'light' }"
              data-testid="theme-light"
              @click="settings.theme = 'light'"
            >
              <Icon name="sun" :size="15" /> {{ t('settings.light') }}
            </button>
            <button
              :class="{ 'is-active': settings.theme === 'dark' }"
              data-testid="theme-dark"
              @click="settings.theme = 'dark'"
            >
              <Icon name="moon" :size="15" /> {{ t('settings.dark') }}
            </button>
          </div>
          <button class="link-btn" @click="toggleTheme()">
            {{ t('settings.toggleThemeQuick') }}
          </button>

          <div class="field">
            <span class="field__label">{{ t('settings.language') }}</span>
            <div class="segmented" style="margin-top: 6px">
              <button
                :class="{ 'is-active': settings.language === 'en' }"
                data-testid="lang-en"
                @click="setLanguage('en')"
              >
                {{ t('language.en') }}
              </button>
              <button
                :class="{ 'is-active': settings.language === 'pt' }"
                data-testid="lang-pt"
                @click="setLanguage('pt')"
              >
                {{ t('language.pt') }}
              </button>
            </div>
          </div>

          <label class="field">
            <span class="field__label">{{ t('settings.fontSize') }}</span>
            <div class="field__row">
              <input
                type="range"
                min="13"
                max="22"
                step="1"
                :value="settings.fontSize"
                data-testid="font-size"
                @input="onFontSize"
              />
              <span class="field__value">{{ settings.fontSize }}px</span>
            </div>
          </label>
        </section>

        <section class="panel">
          <h3 class="panel__title">{{ t('settings.accessibility') }}</h3>
          <label v-for="item in accessibilitySettings" :key="item.key" class="toggle-row" :data-testid="`toggle-row-${item.key}`">
            <span class="toggle-row__text">
              <span class="toggle-row__label">{{ t(item.labelKey) }}</span>
              <span class="toggle-row__desc">{{ t(item.descKey) }}</span>
            </span>
            <span class="switch">
              <input
                type="checkbox"
                :checked="settings[item.key]"
                :data-testid="`toggle-${item.key}`"
                @change="toggleSetting(item.key)"
              />
              <span class="switch__slider" />
            </span>
          </label>
        </section>

        <section class="panel">
          <h3 class="panel__title">{{ t('settings.editor') }}</h3>
          <label v-for="item in booleanSettings" :key="item.key" class="toggle-row" :data-testid="`toggle-row-${item.key}`">
            <span class="toggle-row__text">
              <span class="toggle-row__label">{{ t(item.labelKey) }}</span>
              <span class="toggle-row__desc">{{ t(item.descKey) }}</span>
            </span>
            <span class="switch">
              <input
                type="checkbox"
                :checked="settings[item.key]"
                :data-testid="`toggle-${item.key}`"
                @change="toggleSetting(item.key)"
              />
              <span class="switch__slider" />
            </span>
          </label>
        </section>

        <section class="panel">
          <h3 class="panel__title">{{ t('settings.file') }}</h3>
          <div class="action-grid">
            <button class="btn btn--ghost" data-testid="sidebar-new-file" @click="addFile()">
              <Icon name="plus" :size="16" /> {{ t('settings.new') }}
            </button>
            <button class="btn btn--ghost" data-testid="sidebar-import" @click="openImport">
              <Icon name="upload" :size="16" /> {{ t('settings.import') }}
            </button>
            <button class="btn btn--ghost" data-testid="export-org" @click="exportOrg(currentFile)">
              <Icon name="download" :size="16" /> .org
            </button>
            <button class="btn btn--ghost" data-testid="export-html" @click="exportHtml(currentFile)">
              <Icon name="download" :size="16" /> {{ t('settings.exportHtml') }}
            </button>
            <button class="btn btn--ghost" data-testid="export-pdf" @click="pdf">
              <Icon name="download" :size="16" /> {{ t('settings.exportPdf') }}
            </button>
            <button class="btn btn--ghost" data-testid="copy-html" @click="copy">
              <Icon name="copy" :size="16" /> {{ t('settings.copyHtml') }}
            </button>
            <button
              class="btn btn--ghost"
              data-testid="duplicate-file"
              @click="duplicateFile(currentFile.id)"
            >
              <Icon name="file" :size="16" /> {{ t('settings.duplicate') }}
            </button>
            <button class="btn btn--ghost btn--danger" data-testid="delete-file" @click="removeCurrent">
              <Icon name="trash" :size="16" /> {{ t('settings.delete') }}
            </button>
          </div>
          <input
            ref="fileInput"
            type="file"
            accept=".org,.txt,text/plain"
            hidden
            data-testid="sidebar-import-input"
            @change="onImport"
          />
        </section>

        <section class="panel">
          <button class="link-btn link-btn--danger" data-testid="reset-workspace" @click="reset">
            {{ t('settings.reset') }}
          </button>
        </section>
      </template>

      <template v-else-if="active === 'examples'">
        <section class="panel panel--flush">
          <h3 class="panel__title">{{ t('examples.title') }}</h3>
          <p class="muted examples__intro">{{ t('examples.intro') }}</p>
          <div class="examples">
            <button
              v-for="example in orgExamples"
              :key="example.id"
              class="example-card"
              :data-testid="`example-${example.id}`"
              @click="createFromExample(example)"
            >
              <span class="example-card__icon">
                <Icon :name="example.icon" :size="18" />
              </span>
              <span class="example-card__body">
                <span class="example-card__title">{{ t(example.titleKey) }}</span>
                <span class="example-card__desc">{{ t(example.descriptionKey) }}</span>
              </span>
              <Icon name="plus" :size="16" class="example-card__add" />
            </button>
          </div>
        </section>
      </template>

      <template v-else-if="active === 'document'">
        <section class="panel">
          <h3 class="panel__title">{{ t('stats.title') }}</h3>
          <div class="stat-grid">
            <div class="stat">
              <span class="stat__value">{{ stats.words }}</span>
              <span class="stat__label">{{ t('stats.words') }}</span>
            </div>
            <div class="stat">
              <span class="stat__value">{{ stats.chars }}</span>
              <span class="stat__label">{{ t('stats.chars') }}</span>
            </div>
            <div class="stat">
              <span class="stat__value">{{ stats.lines }}</span>
              <span class="stat__label">{{ t('stats.lines') }}</span>
            </div>
            <div class="stat">
              <span class="stat__value">{{ stats.headlines }}</span>
              <span class="stat__label">{{ t('stats.headlines') }}</span>
            </div>
            <div class="stat">
              <span class="stat__value">{{ stats.todos }}</span>
              <span class="stat__label">{{ t('stats.todos') }}</span>
            </div>
            <div class="stat">
              <span class="stat__value">{{ stats.done }}</span>
              <span class="stat__label">{{ t('stats.done') }}</span>
            </div>
          </div>
          <div class="progress">
            <div class="progress__bar" :style="{ width: `${progress}%` }" />
          </div>
          <p class="muted">
            {{ t('stats.progress', { percent: progress, minutes: stats.readMinutes }) }}
          </p>
        </section>

        <section class="panel panel--flush">
          <h3 class="panel__title">{{ t('toc.title') }}</h3>
          <p v-if="outline.length === 0" class="muted">{{ t('toc.empty') }}</p>
          <nav v-else class="toc" data-testid="toc">
            <button
              v-for="item in outline"
              :key="item.index"
              class="toc__item"
              :style="{ paddingLeft: `${(item.level - 1) * 14 + 10}px` }"
              data-testid="toc-item"
              @click="goTo(item.id)"
            >
              <span class="toc__bullet" :class="`toc__bullet--${Math.min(item.level, 5)}`" />
              <span class="toc__text">{{ item.text }}</span>
            </button>
          </nav>
        </section>
      </template>

      <template v-else>
        <section class="panel">
          <h3 class="panel__title">{{ t('help.title') }}</h3>
          <dl class="help-list">
            <dt>{{ t('help.headingTerm') }}</dt>
            <dd>{{ t('help.headingDesc') }}</dd>
            <dt>{{ t('help.emphasisTerm') }}</dt>
            <dd>{{ t('help.emphasisDesc') }}</dd>
            <dt>{{ t('help.codeTerm') }}</dt>
            <dd>{{ t('help.codeDesc') }}</dd>
            <dt>{{ t('help.listTerm') }}</dt>
            <dd>{{ t('help.listDesc') }}</dd>
            <dt>{{ t('help.taskTerm') }}</dt>
            <dd>{{ t('help.taskDesc') }}</dd>
            <dt>{{ t('help.linkTerm') }}</dt>
            <dd>{{ t('help.linkDesc') }}</dd>
            <dt>{{ t('help.tableTerm') }}</dt>
            <dd>{{ t('help.tableDesc') }}</dd>
            <dt>{{ t('help.blockTerm') }}</dt>
            <dd>{{ t('help.blockDesc') }}</dd>
          </dl>
          <h3 class="panel__title">{{ t('help.shortcuts') }}</h3>
          <dl class="help-list">
            <dt><kbd>Ctrl</kbd> + <kbd>B</kbd></dt>
            <dd>{{ t('help.bold') }}</dd>
            <dt><kbd>Ctrl</kbd> + <kbd>I</kbd></dt>
            <dd>{{ t('help.italic') }}</dd>
            <dt><kbd>Ctrl</kbd> + <kbd>K</kbd></dt>
            <dd>{{ t('help.insertLink') }}</dd>
            <dt><kbd>Ctrl</kbd> + <kbd>F</kbd></dt>
            <dd>{{ t('help.find') }}</dd>
            <dt><kbd>Ctrl</kbd> + <kbd>Z</kbd></dt>
            <dd>{{ t('help.undo') }}</dd>
          </dl>
        </section>

        <section class="panel">
          <h3 class="panel__title">{{ t('help.references') }}</h3>
          <ul class="help-links">
            <li>
              <a href="https://orgmode.org/" target="_blank" rel="noopener noreferrer">
                {{ t('help.orgWebsite') }}
              </a>
            </li>
            <li>
              <a href="https://orgmode.org/manual/" target="_blank" rel="noopener noreferrer">
                {{ t('help.orgManual') }}
              </a>
            </li>
            <li>
              <a
                href="https://orgmode.org/worg/dev/org-syntax.html"
                target="_blank"
                rel="noopener noreferrer"
              >
                {{ t('help.orgSyntax') }}
              </a>
            </li>
            <li>
              <a
                href="https://orgmode.org/quickstart.html"
                target="_blank"
                rel="noopener noreferrer"
              >
                {{ t('help.orgQuickstart') }}
              </a>
            </li>
          </ul>
        </section>

        <section class="panel">
          <button class="btn btn--ghost btn--block" data-testid="about-help" @click="openAbout()">
            <Icon name="info" :size="16" /> {{ t('nav.about') }}
          </button>
        </section>
      </template>
    </div>
  </aside>
</template>
