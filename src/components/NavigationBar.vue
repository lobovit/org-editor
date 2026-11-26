<script setup lang="ts">
import { ref, watch } from 'vue';
import Icon from './Icon.vue';
import { orgCommands } from '../editor/commands';
import { printDocument } from '../export';
import { t } from '../i18n';
import { openAbout } from '../store/ui';
import {
  currentFile,
  renameFile,
  toggleSetting,
  toggleTheme,
  workspace,
} from '../store/workspace';

const settings = workspace.settings;
const logo = `${import.meta.env.BASE_URL}logo-128.png`;
const title = ref(currentFile.value.name);

watch(
  () => currentFile.value,
  (file) => {
    if (document.activeElement?.classList.contains('file-title')) {
      return;
    }
    title.value = file.name;
  },
);

function commitTitle(): void {
  if (title.value.trim()) {
    renameFile(currentFile.value.id, title.value);
    title.value = currentFile.value.name;
  } else {
    title.value = currentFile.value.name;
  }
}

function resetTitle(): void {
  title.value = currentFile.value.name;
}

async function printCurrent(): Promise<void> {
  await printDocument(currentFile.value);
}
</script>

<template>
  <header class="navbar">
    <div class="navbar__left">
      <button
        class="icon-btn"
        :class="{ 'is-active': settings.showExplorer }"
        :title="t('nav.explorer')"
        :aria-label="t('nav.toggleExplorer')"
        data-testid="toggle-explorer"
        @click="toggleSetting('showExplorer')"
      >
        <Icon name="folder" />
      </button>
      <div class="brand">
        <img class="brand__logo" :src="logo" alt="" aria-hidden="true" />
        <span class="brand__name">org-editor</span>
      </div>
      <input
        v-model="title"
        class="file-title"
        spellcheck="false"
        :title="t('nav.renameFile')"
        :aria-label="t('nav.fileName')"
        data-testid="file-title"
        @change="commitTitle"
        @keydown.enter="($event.target as HTMLInputElement).blur()"
        @keydown.esc="resetTitle(); ($event.target as HTMLInputElement).blur()"
      />
    </div>

    <div class="toolbar" role="toolbar" :aria-label="t('nav.formatting')" data-testid="toolbar">
      <button
        class="tool-btn"
        :title="`${t('nav.undo')} (Ctrl+Z)`" :aria-label="`${t('nav.undo')} (Ctrl+Z)`"
        data-testid="tool-undo"
        @click="orgCommands.undo()"
      >
        <Icon name="undo" :size="17" />
      </button>
      <button
        class="tool-btn"
        :title="`${t('nav.redo')} (Ctrl+Shift+Z)`" :aria-label="`${t('nav.redo')} (Ctrl+Shift+Z)`"
        data-testid="tool-redo"
        @click="orgCommands.redo()"
      >
        <Icon name="redo" :size="17" />
      </button>
      <span class="tool-sep" />
      <button
        class="tool-btn"
        :title="`${t('nav.bold')} (Ctrl+B)`" :aria-label="`${t('nav.bold')} (Ctrl+B)`"
        data-testid="tool-bold"
        @click="orgCommands.bold()"
      >
        <span class="fmt fmt-b" aria-hidden="true">B</span>
      </button>
      <button
        class="tool-btn"
        :title="`${t('nav.italic')} (Ctrl+I)`" :aria-label="`${t('nav.italic')} (Ctrl+I)`"
        data-testid="tool-italic"
        @click="orgCommands.italic()"
      >
        <span class="fmt fmt-i" aria-hidden="true">I</span>
      </button>
      <button
        class="tool-btn"
        :title="t('nav.underline')" :aria-label="t('nav.underline')"
        data-testid="tool-underline"
        @click="orgCommands.underline()"
      >
        <span class="fmt fmt-u" aria-hidden="true">U</span>
      </button>
      <button
        class="tool-btn"
        :title="t('nav.strikethrough')" :aria-label="t('nav.strikethrough')"
        data-testid="tool-strikethrough"
        @click="orgCommands.strikethrough()"
      >
        <span class="fmt fmt-s" aria-hidden="true">S</span>
      </button>
      <button
        class="tool-btn"
        :title="t('nav.code')" :aria-label="t('nav.code')"
        data-testid="tool-code"
        @click="orgCommands.code()"
      >
        <span class="fmt fmt-code" aria-hidden="true">&lt;/&gt;</span>
      </button>
      <span class="tool-sep" />
      <button
        class="tool-btn"
        :title="t('nav.heading')" :aria-label="t('nav.heading')"
        data-testid="tool-heading"
        @click="orgCommands.heading()"
      >
        <span class="fmt fmt-head" aria-hidden="true">H</span>
      </button>
      <button
        class="tool-btn"
        :title="t('nav.ulist')" :aria-label="t('nav.ulist')"
        data-testid="tool-ulist"
        @click="orgCommands.ulist()"
      >
        <span class="fmt fmt-list" aria-hidden="true">•</span>
      </button>
      <button
        class="tool-btn"
        :title="t('nav.olist')" :aria-label="t('nav.olist')"
        data-testid="tool-olist"
        @click="orgCommands.olist()"
      >
        <span class="fmt fmt-ol" aria-hidden="true">1.</span>
      </button>
      <button
        class="tool-btn"
        :title="t('nav.clist')" :aria-label="t('nav.clist')"
        data-testid="tool-clist"
        @click="orgCommands.clist()"
      >
        <span class="fmt fmt-check" aria-hidden="true">☑</span>
      </button>
      <span class="tool-sep" />
      <button
        class="tool-btn"
        :title="t('nav.quote')" :aria-label="t('nav.quote')"
        data-testid="tool-quote"
        @click="orgCommands.quote()"
      >
        <span class="fmt fmt-quote" aria-hidden="true">❝</span>
      </button>
      <button
        class="tool-btn"
        :title="t('nav.src')" :aria-label="t('nav.src')"
        data-testid="tool-src"
        @click="orgCommands.src()"
      >
        <span class="fmt fmt-code" aria-hidden="true">{&nbsp;}</span>
      </button>
      <button
        class="tool-btn"
        :title="t('nav.table')" :aria-label="t('nav.table')"
        data-testid="tool-table"
        @click="orgCommands.table()"
      >
        <span class="fmt fmt-table" aria-hidden="true">▦</span>
      </button>
      <button
        class="tool-btn"
        :title="`${t('nav.link')} (Ctrl+K)`" :aria-label="`${t('nav.link')} (Ctrl+K)`"
        data-testid="tool-link"
        @click="orgCommands.link()"
      >
        <Icon name="link" :size="17" />
      </button>
      <button
        class="tool-btn"
        :title="t('nav.image')" :aria-label="t('nav.image')"
        data-testid="tool-image"
        @click="orgCommands.image()"
      >
        <Icon name="image" :size="17" />
      </button>
      <button
        class="tool-btn"
        :title="t('nav.hr')" :aria-label="t('nav.hr')"
        data-testid="tool-hr"
        @click="orgCommands.horizontalRule()"
      >
        <span class="fmt fmt-hr" aria-hidden="true">—</span>
      </button>
    </div>

    <div class="navbar__right">
      <button
        class="icon-btn"
        :class="{ 'is-active': settings.showPreview }"
        :title="t('nav.togglePreview')"
        :aria-label="t('nav.togglePreview')"
        data-testid="toggle-preview"
        @click="toggleSetting('showPreview')"
      >
        <Icon :name="settings.showPreview ? 'eye' : 'eye-off'" />
      </button>
      <button
        class="icon-btn"
        :title="t('nav.print')"
        :aria-label="t('nav.print')"
        data-testid="print-document"
        @click="printCurrent"
      >
        <Icon name="printer" />
      </button>
      <button
        class="icon-btn"
        :title="settings.theme === 'dark' ? t('nav.themeLight') : t('nav.themeDark')"
        :aria-label="settings.theme === 'dark' ? t('nav.themeLight') : t('nav.themeDark')"
        data-testid="toggle-theme"
        @click="toggleTheme()"
      >
        <Icon :name="settings.theme === 'dark' ? 'sun' : 'moon'" />
      </button>
      <button
        class="icon-btn navbar__about"
        :title="t('nav.about')"
        :aria-label="t('nav.about')"
        data-testid="about-open"
        @click="openAbout()"
      >
        <Icon name="info" />
      </button>
      <button
        class="icon-btn"
        :class="{ 'is-active': settings.showSideBar }"
        :title="t('nav.toggleSidebar')"
        :aria-label="t('nav.toggleSidebarAria')"
        data-testid="toggle-sidebar"
        @click="toggleSetting('showSideBar')"
      >
        <Icon name="menu" />
      </button>
    </div>
  </header>
</template>
