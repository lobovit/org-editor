<script setup lang="ts">
import { onMounted, ref } from 'vue';
import pkg from '../../package.json';
import Icon from './Icon.vue';
import { t } from '../i18n';

const emit = defineEmits<{ close: [] }>();

const dialog = ref<HTMLElement | null>(null);
const version = pkg.version;
const logo = `${import.meta.env.BASE_URL}logo.png`;
const repository = 'https://github.com/lobovit/org-editor';

onMounted(() => {
  dialog.value?.focus();
});

function onKeydown(event: KeyboardEvent): void {
  if (event.key === 'Escape') {
    emit('close');
    return;
  }
  if (event.key !== 'Tab' || !dialog.value) {
    return;
  }
  const focusables = Array.from(
    dialog.value.querySelectorAll<HTMLElement>('a[href], button:not([disabled])'),
  );
  if (focusables.length === 0) {
    return;
  }
  const first = focusables[0];
  const last = focusables[focusables.length - 1];
  const atStart = document.activeElement === first || document.activeElement === dialog.value;
  if (event.shiftKey && atStart) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault();
    first.focus();
  }
}
</script>

<template>
  <div class="about-backdrop" data-testid="about-modal" @click.self="$emit('close')">
    <div
      ref="dialog"
      class="about"
      role="dialog"
      aria-modal="true"
      aria-labelledby="about-title"
      tabindex="-1"
      @keydown="onKeydown"
    >
      <button
        class="icon-btn about__close"
        :title="t('about.close')"
        :aria-label="t('about.close')"
        data-testid="about-close"
        @click="$emit('close')"
      >
        <Icon name="close" />
      </button>

      <div class="about__brand">
        <img class="about__logo" :src="logo" alt="" aria-hidden="true" />
        <span id="about-title" class="about__name">org-editor</span>
      </div>
      <p class="about__version">{{ t('about.version', { version }) }}</p>
      <p class="about__tagline">{{ t('about.tagline') }}</p>
      <p class="about__description">{{ t('about.description') }}</p>

      <dl class="about__meta">
        <div>
          <dt>{{ t('about.license') }}</dt>
          <dd>
            <a
              href="https://www.gnu.org/licenses/gpl-3.0.html"
              target="_blank"
              rel="noopener noreferrer"
            >
              {{ t('about.licenseName') }}
            </a>
          </dd>
        </div>
        <div>
          <dt>{{ t('about.source') }}</dt>
          <dd>
            <a :href="repository" target="_blank" rel="noopener noreferrer">
              github.com/lobovit/org-editor
            </a>
          </dd>
        </div>
      </dl>

      <p class="about__tech">{{ t('about.builtWith') }}</p>
    </div>
  </div>
</template>
