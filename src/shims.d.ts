declare module 'highlight.js/lib/languages/*' {
  const language: unknown;
  export default language;
}

declare module '*?raw' {
  const content: string;
  export default content;
}

