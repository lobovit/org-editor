<script setup lang="ts">
import Icon from './Icon.vue';
import { t } from '../i18n';
import { currentFile, parsed, stats, workspace } from '../store/workspace';
import { cursor } from '../store/ui';

const settings = workspace.settings;

function modeLabel(): string {
  return settings.focusMode ? t('status.focus') : t('status.orgMode');
}
</script>

<template>
  <footer class="statusbar">
    <div class="statusbar__left">
      <Icon name="org" :size="15" />
      <span class="statusbar__file" data-testid="status-file">{{ currentFile.name }}</span>
      <span class="statusbar__badge" data-testid="status-mode">{{ modeLabel() }}</span>
      <span
        v-if="parsed.doc.error"
        class="statusbar__badge statusbar__badge--error"
        data-testid="status-error"
      >
        {{ t('status.parseError') }}
      </span>
    </div>
    <div class="statusbar__center">
      <span data-testid="status-position">
        {{ t('status.lineCol', { line: cursor.line, col: cursor.column }) }}
      </span>
      <span v-if="cursor.selectionLength" data-testid="status-selection">
        {{ t('status.selected', { count: cursor.selectionLength }) }}
      </span>
    </div>
    <div class="statusbar__right">
      <span data-testid="status-words">{{ t('status.words', { count: stats.words }) }}</span>
      <span>{{ t('status.chars', { count: stats.chars }) }}</span>
      <span class="statusbar__badge" data-testid="status-tasks">
        {{ t('status.tasks', { done: stats.done, total: stats.todos + stats.done }) }}
      </span>
    </div>
  </footer>
</template>
