<script setup lang="ts">
import { onMounted, watch, watchEffect } from 'vue';
import { setLocale } from './i18n';
import NavigationBar from './components/NavigationBar.vue';
import Explorer from './components/Explorer.vue';
import EditorPane from './components/EditorPane.vue';
import PreviewPane from './components/PreviewPane.vue';
import SideBar from './components/SideBar.vue';
import StatusBar from './components/StatusBar.vue';
import AboutModal from './components/AboutModal.vue';
import { workspace } from './store/workspace';
import { closeAbout, ui } from './store/ui';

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

watchEffect(() => {
  const root = document.documentElement;
  root.dataset.contrast = settings.highContrast ? 'high' : 'normal';
  root.dataset.reduceMotion = settings.reduceMotion ? 'true' : 'false';
  root.dataset.underlineLinks = settings.underlineLinks ? 'true' : 'false';
  root.dataset.spacing = settings.comfortableSpacing ? 'comfortable' : 'normal';
});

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
        role="status"
        aria-live="polite"
        aria-atomic="true"
        :class="`toast--${ui.toastType}`"
      >
        {{ ui.toast }}
      </div>
    </transition>
    <AboutModal v-if="ui.aboutOpen" @close="closeAbout" />
  </div>
</template>
