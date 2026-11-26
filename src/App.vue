<script setup lang="ts">
import { onMounted, watch } from 'vue';
import { setLocale } from './i18n';
import NavigationBar from './components/NavigationBar.vue';
import Explorer from './components/Explorer.vue';
import EditorPane from './components/EditorPane.vue';
import PreviewPane from './components/PreviewPane.vue';
import SideBar from './components/SideBar.vue';
import StatusBar from './components/StatusBar.vue';
import { workspace } from './store/workspace';
import { ui } from './store/ui';

const settings = workspace.settings;

function applyTheme(theme: string): void {
  document.documentElement.dataset.theme = theme;
}

watch(
  () => settings.theme,
  (theme) => applyTheme(theme),
  { immediate: false },
);

watch(
  () => settings.language,
  (language) => setLocale(language),
);

onMounted(() => {
  applyTheme(settings.theme);
  setLocale(settings.language);
});
</script>

<template>
  <div class="app" data-testid="app">
    <NavigationBar />
    <div class="app__body">
      <Explorer v-show="settings.showExplorer" />
      <EditorPane />
      <PreviewPane v-show="settings.showPreview" />
      <SideBar v-show="settings.showSideBar" />
    </div>
    <StatusBar />
    <transition name="toast">
      <div
        v-if="ui.toast"
        class="toast"
        data-testid="toast"
        :class="`toast--${ui.toastType}`"
      >
        {{ ui.toast }}
      </div>
    </transition>
  </div>
</template>
