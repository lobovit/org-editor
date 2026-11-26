<script setup lang="ts">
import { nextTick, ref } from 'vue';
import Icon from './Icon.vue';
import { locale, t } from '../i18n';
import {
  addFile,
  deleteFile,
  duplicateFile,
  importFile,
  renameFile,
  selectFile,
  workspace,
} from '../store/workspace';
import { readFileAsText } from '../export';
import { notify } from '../store/ui';

const editingId = ref<string | null>(null);
const draft = ref('');
const listRef = ref<HTMLDivElement | null>(null);
const fileInput = ref<HTMLInputElement | null>(null);

function startRename(id: string, name: string): void {
  editingId.value = id;
  draft.value = name;
  nextTick(() => {
    const input = listRef.value?.querySelector<HTMLInputElement>('.file-row__input');
    input?.focus();
    input?.select();
  });
}

function commitRename(): void {
  if (editingId.value) {
    renameFile(editingId.value, draft.value);
    editingId.value = null;
  }
}

function cancelRename(): void {
  editingId.value = null;
}

function remove(id: string): void {
  if (window.confirm(t('explorer.deleteConfirm'))) {
    deleteFile(id);
    notify(t('notify.deleted'), 'info');
  }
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

function openImport(): void {
  fileInput.value?.click();
}

function formatDate(timestamp: number): string {
  try {
    return new Intl.DateTimeFormat(locale.value === 'pt' ? 'pt-BR' : 'en-US', {
      dateStyle: 'short',
      timeStyle: 'short',
    }).format(new Date(timestamp));
  } catch {
    return '';
  }
}
</script>

<template>
  <aside class="explorer" data-testid="explorer">
    <div class="explorer__head">
      <span class="explorer__title" data-testid="explorer-title">{{ t('explorer.title') }}</span>
      <button
        class="icon-btn icon-btn--sm"
        :title="t('explorer.newFile')"
        :aria-label="t('explorer.newFile')"
        data-testid="new-file"
        @click="addFile()"
      >
        <Icon name="plus" :size="16" />
      </button>
    </div>

    <div ref="listRef" class="explorer__list">
      <div
        v-for="file in workspace.files"
        :key="file.id"
        class="file-row"
        :class="{ 'is-active': file.id === workspace.currentId }"
        :title="formatDate(file.updatedAt)"
        data-testid="file-row"
        :data-file-id="file.id"
      >
        <template v-if="editingId === file.id">
          <Icon name="file" :size="16" class="file-row__icon" />
          <input
            v-model="draft"
            class="file-row__input"
            :aria-label="t('explorer.rename')"
            spellcheck="false"
            @keydown.enter.prevent="commitRename"
            @keydown.esc.prevent="cancelRename"
            @blur="commitRename"
          />
        </template>
        <button
          v-else
          class="file-row__main"
          :aria-current="file.id === workspace.currentId ? 'true' : undefined"
          @click="selectFile(file.id)"
          @dblclick="startRename(file.id, file.name)"
        >
          <Icon name="file" :size="16" class="file-row__icon" />
          <span class="file-row__name">{{ file.name }}</span>
        </button>
        <span class="file-row__actions">
          <button
            :title="t('explorer.rename')"
            :aria-label="t('explorer.rename')"
            @click.stop="startRename(file.id, file.name)"
          >
            <Icon name="pencil" :size="14" />
          </button>
          <button
            :title="t('explorer.duplicate')"
            :aria-label="t('explorer.duplicate')"
            @click.stop="duplicateFile(file.id)"
          >
            <Icon name="copy" :size="14" />
          </button>
          <button
            :title="t('explorer.delete')"
            :aria-label="t('explorer.delete')"
            @click.stop="remove(file.id)"
          >
            <Icon name="trash" :size="14" />
          </button>
        </span>
      </div>
    </div>

    <div class="explorer__foot">
      <button class="btn btn--ghost btn--block" data-testid="import-org" @click="openImport">
        <Icon name="upload" :size="16" />
        {{ t('explorer.import') }}
      </button>
      <button class="btn btn--primary btn--block" data-testid="new-file-bottom" @click="addFile()">
        <Icon name="plus" :size="16" />
        {{ t('explorer.newFile') }}
      </button>
      <input
        ref="fileInput"
        type="file"
        accept=".org,.txt,text/plain"
        hidden
        data-testid="import-input"
        @change="onImport"
      />
    </div>
  </aside>
</template>
