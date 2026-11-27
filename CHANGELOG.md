# Changelog

## 0.1.0 - 2026-11-26

### Added

- **Production deployment.** A multi-stage Docker image serves the static build with nginx, security headers and a `/healthz` endpoint. The app is an installable PWA with an offline shell, and a GitHub Actions workflow runs quality, build, parser, Playwright and container smoke tests.
- **GitHub Pages deployment.** A Pages workflow deploys after CI succeeds, and `make publish` validates and pushes `main` to trigger it. Pages does not apply the nginx security headers.
- **Unicorn logo and app icon.** A unicorn with glasses and a teal mane now appears in the navbar, the About dialog, the favicon and the README.
- **Responsive phone and tablet layouts.** On phones, the formatting toolbar moves to a second navbar row and the preview opens as a full-screen overlay. On medium widths, the explorer and sidebar overlay the editor instead of shrinking it.
- **Org-mode references.** The Help panel and README link to the Org mode website, manual, syntax reference and quickstart.
- **Org-mode editing with live preview.** The CodeMirror editor highlights Org syntax and renders semantic HTML beside the source as you type. Files persist in the current browser.
- **Org, HTML and PDF export, plus print and copy HTML.** HTML export includes the document styles. PDF and print use the browser print pipeline, so text stays selectable.
- **moderncv resume rendering.** Documents with `#+LATEX_CLASS: moderncv` render as a styled HTML resume, including contact macros, banking-style sections and right-aligned date ranges.
- **Example template gallery.** The Examples panel creates editable files from templates for resumes, tables, lists, tasks, reading notes, code, meeting notes, articles, book manuscripts, thesis reports, Mermaid diagrams and UML diagrams.
- **Mermaid diagrams.** `#+BEGIN_SRC mermaid` blocks render as SVG in the preview and in exported documents. Mermaid loads only when a document contains a diagram.
- **Document panel.** The sidebar combines the outline with word and task statistics in one place.
- **Accessibility settings.** Settings include high contrast, reduced motion, underlined links and comfortable spacing. Each option persists, and the contrast and motion defaults follow the operating system preferences.
- **Keyboard navigation and screen-reader support.** Sidebar tabs use tab semantics and arrow-key navigation. File rows are reachable from the keyboard. Icon controls have accessible names, focus indicators are visible, toasts announce through a live region, and the About dialog traps and restores focus.
- **Print and About actions.** The toolbar provides print and About org-editor buttons. The About dialog shows the version, license and source link.
- **English and Portuguese interface.** The language setting updates the document language, document title and all interface text.

### Fixed

- **Raw blocks display their original characters.** Code, example and Mermaid blocks previously escaped their content twice, so `<` and `>` appeared as entities and Mermaid sources failed to parse. The writer escapes raw block content once.

### Known issues

- **Manual assistive-technology audit pending.** The accessibility settings and keyboard paths are implemented and covered by Playwright tests. No NVDA, JAWS or VoiceOver session has run.
- **PDF pagination depends on the browser print dialog.** Page size, margins and page numbers come from the browser, not from the document.
- **Exported diagrams are static SVG.** Interactive Mermaid behavior does not survive export.

### Deliberate omissions

- **No backend or multi-device sync.** Workspace data stays in the current browser's `localStorage`.
- **moderncv documents render without TeX.** The renderer produces HTML and uses the browser print pipeline, so it needs no LaTeX installation.
