import { createApp } from 'vue';
import App from './App.vue';
import './styles/app.css';
import './styles/org.css';
import { setLocale } from './i18n';
import { workspace } from './store/workspace';

document.documentElement.dataset.theme = workspace.settings.theme;
setLocale(workspace.settings.language);

createApp(App).mount('#app');

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register(`${import.meta.env.BASE_URL}sw.js`)
      .catch(() => {
        // Service workers are an enhancement; the app still runs without one.
      });
  });
}
