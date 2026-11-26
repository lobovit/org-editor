<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { createEditor } from '../editor/setup';
import type { EditorHandle } from '../editor/setup';
import { activeEditor } from '../editor/activeEditor';
import { emitScroll, onScroll } from '../editor/scrollBus';
import { t } from '../i18n';
import { currentFile, updateContent, workspace } from '../store/workspace';
import { cursor } from '../store/ui';

const host = ref<HTMLDivElement | null>(null);
const settings = workspace.settings;

let handle: EditorHandle | null = null;
let offScroll: (() => void) | null = null;
let scrollEl: HTMLElement | null = null;
let syncing = false;

function applySettings(): void {
  handle?.setLineNumbers(settings.lineNumbers);
  handle?.setFocusMode(settings.focusMode);
  handle?.setWordWrap(settings.wordWrap);
}

function handleEditorScroll(): void {
  if (syncing || !scrollEl || !settings.scrollSync) {
    return;
  }
  const max = scrollEl.scrollHeight - scrollEl.clientHeight;
  emitScroll('preview', max > 0 ? scrollEl.scrollTop / max : 0);
}

function destroyEditor(): void {
  if (scrollEl) {
    scrollEl.removeEventListener('scroll', handleEditorScroll);
  }
  scrollEl = null;
  offScroll?.();
  offScroll = null;
  activeEditor.set(null);
  handle?.view.destroy();
  handle = null;
}

function mountEditor(focus = false): void {
  if (!host.value) {
    return;
  }
  handle = createEditor({
    parent: host.value,
    doc: currentFile.value.content,
    lineNumbers: settings.lineNumbers,
    focusMode: settings.focusMode,
    wordWrap: settings.wordWrap,
    ariaLabel: t('editor.ariaLabel'),
    onChange: (value) => updateContent(value),
    onCursor: (info) => {
      Object.assign(cursor, info);
    },
  });
  activeEditor.set(handle.view);
  scrollEl = handle.view.scrollDOM;
  scrollEl.addEventListener('scroll', handleEditorScroll, { passive: true });
  offScroll = onScroll('editor', (ratio) => {
    if (!scrollEl || !settings.scrollSync) {
      return;
    }
    syncing = true;
    const max = scrollEl.scrollHeight - scrollEl.clientHeight;
    scrollEl.scrollTop = ratio * max;
    requestAnimationFrame(() => {
      syncing = false;
    });
  });
  if (focus) {
    handle.view.focus();
  }
}

onMounted(() => {
  mountEditor(false);
});

watch(
  () => currentFile.value.id,
  () => {
    if (!host.value) {
      return;
    }
    destroyEditor();
    mountEditor(true);
  },
);

watch(
  () => currentFile.value.content,
  (content) => {
    if (!handle) {
      return;
    }
    const view = handle.view;
    if (view.state.doc.toString() === content) {
      return;
    }
    const anchor = Math.min(view.state.selection.main.head, content.length);
    view.dispatch({
      changes: { from: 0, to: view.state.doc.length, insert: content },
      selection: { anchor },
    });
  },
);

watch(
  () => [settings.lineNumbers, settings.focusMode, settings.wordWrap],
  applySettings,
);

watch(
  () => settings.language,
  () => handle?.setAriaLabel(t('editor.ariaLabel')),
);

watch(
  () => settings.showPreview,
  (visible) => {
    if (visible && settings.scrollSync) {
      requestAnimationFrame(handleEditorScroll);
    }
  },
);

onBeforeUnmount(() => {
  destroyEditor();
});
</script>

<template>
  <section class="pane pane--editor">
    <div
      ref="host"
      class="editor-host"
      data-testid="editor"
      :style="{ '--editor-font-size': `${settings.fontSize}px` }"
    />
  </section>
</template>
