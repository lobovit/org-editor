<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { t } from '../i18n';
import { currentFile, currentHtml, workspace } from '../store/workspace';
import { emitScroll, onScroll } from '../editor/scrollBus';

const scroller = ref<HTMLDivElement | null>(null);
const article = ref<HTMLElement | null>(null);
const settings = workspace.settings;

let syncing = false;
let off: (() => void) | null = null;
let diagramTimer: ReturnType<typeof setTimeout> | undefined;

function handlePreviewScroll(): void {
  if (syncing || !scroller.value || !settings.scrollSync) {
    return;
  }
  const el = scroller.value;
  const max = el.scrollHeight - el.clientHeight;
  emitScroll('editor', max > 0 ? el.scrollTop / max : 0);
}

function scheduleDiagrams(): void {
  if (diagramTimer) {
    clearTimeout(diagramTimer);
  }
  diagramTimer = setTimeout(async () => {
    const root = article.value;
    if (!root || !root.querySelector('pre.mermaid:not([data-processed])')) {
      return;
    }
    try {
      const { renderMermaidIn } = await import('../diagrams');
      await renderMermaidIn(root);
    } catch {
      // Keep the Mermaid source visible if the renderer cannot load.
    }
  }, 120);
}

watch(currentHtml, () => {
  nextTick(scheduleDiagrams);
});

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
  nextTick(scheduleDiagrams);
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
    target?.scrollIntoView({
      behavior: settings.reduceMotion ? 'auto' : 'smooth',
      block: 'start',
    });
  } else if (/^https?:/i.test(href)) {
    event.preventDefault();
    window.open(href, '_blank', 'noopener,noreferrer');
  }
}

onBeforeUnmount(() => {
  if (diagramTimer) {
    clearTimeout(diagramTimer);
  }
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
        ref="article"
        class="org-preview preview-doc"
        data-testid="preview"
        :aria-label="t('preview.ariaLabel')"
        :style="{ fontSize: `${settings.fontSize}px` }"
        @click="onClick"
        v-html="currentHtml"
      />
    </div>
  </section>
</template>
