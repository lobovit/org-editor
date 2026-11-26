<script setup lang="ts">
import { computed } from 'vue';

const props = defineProps<{ name: string; size?: number }>();

interface IconDef {
  paths: string[];
  circles?: { cx: number; cy: number; r: number }[];
  rects?: { x: number; y: number; w: number; h: number; rx?: number }[];
}

const icons: Record<string, IconDef> = {
  folder: { paths: ['M3 6.5A2 2 0 0 1 5 4.5h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z'] },
  menu: { paths: ['M4 7h16', 'M4 12h16', 'M4 17h16'] },
  eye: {
    paths: ['M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z'],
    circles: [{ cx: 12, cy: 12, r: 3 }],
  },
  'eye-off': {
    paths: [
      'M3 3l18 18',
      'M10.6 6.1A9.9 9.9 0 0 1 12 6c6 0 9.5 6 9.5 6a15 15 0 0 1-2.6 3.2',
      'M6.2 6.9A15 15 0 0 0 2.5 12S6 18 12 18a9.6 9.6 0 0 0 3.4-.6',
    ],
    circles: [{ cx: 12, cy: 12, r: 3 }],
  },
  download: { paths: ['M12 3v11', 'M7.5 10L12 14.5 16.5 10', 'M4 20h16'] },
  upload: { paths: ['M12 16V5', 'M7.5 9.5L12 5l4.5 4.5', 'M4 20h16'] },
  sun: {
    paths: ['M12 2v2', 'M12 20v2', 'M4.2 4.2l1.4 1.4', 'M18.4 18.4l1.4 1.4', 'M2 12h2', 'M20 12h2', 'M4.2 19.8l1.4-1.4', 'M18.4 5.6l1.4-1.4'],
    circles: [{ cx: 12, cy: 12, r: 4 }],
  },
  moon: { paths: ['M21 12.9A9 9 0 1 1 11.1 3a7 7 0 0 0 9.9 9.9z'] },
  plus: { paths: ['M12 5v14', 'M5 12h14'] },
  trash: { paths: ['M4 7h16', 'M9 7V5h6v2', 'M6.5 7l1 13h9l1-13'] },
  pencil: { paths: ['M4 20h4L20 8l-4-4L4 16z', 'M13.5 6.5l4 4'] },
  copy: { paths: ['M9 9h9a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H9a1 1 0 0 1-1-1v-9a1 1 0 0 1 1-1z', 'M5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1'] },
  file: { paths: ['M6 3h8l4 4v14H6z', 'M14 3v4h4'] },
  close: { paths: ['M6 6l12 12', 'M18 6L6 18'] },
  check: { paths: ['M5 12.5l4.5 4.5L19 7'] },
  chevron: { paths: ['M9 6l6 6-6 6'] },
  'chevron-down': { paths: ['M6 9l6 6 6-6'] },
  external: { paths: ['M14 4h6v6', 'M20 4l-9 9', 'M19 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1h5'] },
  refresh: { paths: ['M20 11a8 8 0 1 0-2.3 5.7', 'M20 5v6h-6'] },
  link: { paths: ['M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1.3 1.3', 'M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1.3-1.3'] },
  image: {
    paths: ['M4 5h16a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1z', 'M4 16l4.5-4.5a1 1 0 0 1 1.4 0L15 16', 'M15 13l2-2a1 1 0 0 1 1.4 0L21 13'],
    circles: [{ cx: 8.5, cy: 9, r: 1.5 }],
  },
  printer: { paths: ['M6 9V3h12v6', 'M6 18H4a1 1 0 0 1-1-1v-6a1 1 0 0 1 1-1h16a1 1 0 0 1 1 1v6a1 1 0 0 1-1 1h-2', 'M6 14h12v7H6z'] },
  undo: { paths: ['M9 7L4 12l5 5', 'M4 12h9a6 6 0 0 1 6 6v1'] },
  redo: { paths: ['M15 7l5 5-5 5', 'M20 12h-9a6 6 0 0 0-6 6v1'] },
  toc: { paths: ['M4 6h16', 'M7 12h13', 'M10 18h10'] },
  info: {
    paths: ['M12 11v6', 'M12 8h.01'],
    circles: [{ cx: 12, cy: 12, r: 9 }],
  },
  settings: {
    paths: ['M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z', 'M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.9.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.9 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.9l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.9.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.9-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.9V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z'],
  },
  chart: { paths: ['M4 20V10', 'M10 20V4', 'M16 20v-7', 'M22 20H2'] },
  help: {
    paths: ['M9.1 9a3 3 0 1 1 4.2 2.7c-.8.4-1.3 1.2-1.3 2.1v.2', 'M12 17h.01'],
    circles: [{ cx: 12, cy: 12, r: 9 }],
  },
  diagram: {
    paths: ['M9 5h6', 'M12 9v4', 'M9 19h6'],
    rects: [
      { x: 3, y: 3, w: 6, h: 4, rx: 1 },
      { x: 15, y: 3, w: 6, h: 4, rx: 1 },
      { x: 3, y: 16, w: 6, h: 4, rx: 1 },
      { x: 15, y: 16, w: 6, h: 4, rx: 1 },
    ],
  },
  book: { paths: ['M4 5.5A1.5 1.5 0 0 1 5.5 4H20v16H5.5A1.5 1.5 0 0 1 4 18.5z', 'M4 18.5A1.5 1.5 0 0 1 5.5 17H20'] },
  code: { paths: ['M8 8l-4 4 4 4', 'M16 8l4 4-4 4', 'M13 5l-2 14'] },
  calendar: { paths: ['M5 5h14a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1z', 'M4 9h16', 'M8 3v4', 'M16 3v4'] },
  table: { paths: ['M4 5h16a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1z', 'M3 10h18', 'M3 15h18', 'M9 5v14', 'M15 5v14'] },
  'check-square': { paths: ['M9 5H5a1 1 0 0 0-1 1v13a1 1 0 0 0 1 1h13a1 1 0 0 0 1-1v-4', 'M8 12l3 3L21 5'] },
  org: { paths: ['M6 5l6 14L18 5', 'M4 12h5', 'M15 12h5'] },
};

const icon = computed(() => icons[props.name] ?? icons.file);
const dimension = computed(() => props.size ?? 18);
</script>

<template>
  <svg
    class="icon"
    :width="dimension"
    :height="dimension"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="1.7"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
  >
    <rect
      v-for="(rect, i) in icon.rects"
      :key="`r${i}`"
      :x="rect.x"
      :y="rect.y"
      :width="rect.w"
      :height="rect.h"
      :rx="rect.rx"
    />
    <path v-for="(d, i) in icon.paths" :key="`p${i}`" :d="d" />
    <circle
      v-for="(circle, i) in icon.circles"
      :key="`c${i}`"
      :cx="circle.cx"
      :cy="circle.cy"
      :r="circle.r"
    />
  </svg>
</template>

<style scoped>
.icon {
  display: block;
  flex: none;
}
</style>
