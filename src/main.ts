import { createApp } from 'vue';
import App from './App.vue';
import './styles/app.css';
import './styles/org.css';
import { setLocale } from './i18n';
import { workspace } from './store/workspace';

document.documentElement.dataset.theme = workspace.settings.theme;
setLocale(workspace.settings.language);

createApp(App).mount('#app');
