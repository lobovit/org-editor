<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { currentFile, currentHtml, workspace } from '../store/workspace';
import { emitScroll, onScroll } from '../editor/scrollBus';

const scroller = ref<HTMLDivElement | null>(null);
const settings = workspace.settings;

let syncing = false;
let off: (() => void) | null = null;

function handlePreviewScroll(): void {
  if (syncing || !scroller.value || !settings.scrollSync) {
    return;
  }
  const el = scroller.value;
  const max = el.scrollHeight - el.clientHeight;
  emitScroll('editor', max > 0 ? el.scrollTop / max : 0);
}

onMounted(() => {
  off = onScroll('preview', (ratio) => {
    if (!scroller.value || !settings.scrollSync) {
      return;
    }
    syncing = true;
    const el = scroller.value;
    const max = el.scrollHeight - el.clientHeight;
    el.scrollTop = ratio * max;
    requestAnimationFrame(() => {
      syncing = false;
    });
  });
});

watch(
  () => currentFile.value.id,
  () => {
    if (scroller.value) {
      scroller.value.scrollTop = 0;
    }
  },
);

function onClick(event: MouseEvent): void {
  const anchor = (event.target as Element | null)?.closest('a');
  if (!anchor) {
    return;
  }
  const href = anchor.getAttribute('href') ?? '';
  if (href.startsWith('#')) {
    event.preventDefault();
    const id = decodeURIComponent(href.slice(1));
    const container = scroller.value;
    if (!container) {
      return;
    }
    const target =
      (document.getElementById(id) as HTMLElement | null) ??
      (container.querySelector(`[id="${id.replace(/"/g, '\\"')}"]`) as HTMLElement | null);
    target?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  } else if (/^https?:/i.test(href)) {
    event.preventDefault();
    window.open(href, '_blank', 'noopener,noreferrer');
  }
}

onBeforeUnmount(() => {
  off?.();
});
</script>

<template>
  <section class="pane pane--preview">
    <div
      ref="scroller"
      class="preview-scroll"
      data-testid="preview-scroll"
      @scroll.passive="handlePreviewScroll"
    >
      <article
        class="org-preview preview-doc"
        data-testid="preview"
        :style="{ fontSize: `${settings.fontSize}px` }"
        @click="onClick"
        v-html="currentHtml"
      />
    </div>
  </section>
</template>
