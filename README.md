<div align="center">

  <img src="public/logo.png" alt="org-editor unicorn logo" width="160" height="160" />

# org-editor

**A StackEdit-style Org-mode editor that runs entirely in your browser.**

![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white)
![Vue 3](https://img.shields.io/badge/Vue_3-42B883?style=flat-square&logo=vuedotjs&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-646CFF?style=flat-square&logo=vite&logoColor=white)
![CodeMirror 6](https://img.shields.io/badge/CodeMirror_6-D30707?style=flat-square)
![Playwright](https://img.shields.io/badge/Tested_with-Playwright-2EAD33?style=flat-square&logo=playwright&logoColor=white)
![License: GPLv3](https://img.shields.io/badge/License-GPLv3-2C8EBB?style=flat-square)

<img src="docs/screenshot.png" alt="org-editor with live Org-mode preview" width="100%" />

</div>

org-editor is a local-first Org-mode editor inspired by StackEdit. Write Org in a CodeMirror
editor and see a semantic HTML preview update beside it. Files live in `localStorage`; no
account, backend, or TeX installation is required.

## Features

- Live split view with synchronized scrolling.
- CodeMirror 6 editor with Org syntax highlighting and toolbar formatting.
- Org parser and HTML writer covering headings, lists, tables, blocks, links, footnotes and more.
- Native `moderncv` rendering for resumes, including contact macros and date alignment.
- Mermaid diagrams rendered as SVG from `#+BEGIN_SRC mermaid` blocks, in preview and exports.
- File explorer with automatic local persistence.
- Example library with ready-to-use Org templates for résumés, tables, lists, tasks, notes, code, book manuscripts, reports, diagrams and more.
- Document panel with outline, statistics and task counters, plus automatic TOC.
- Light/dark themes, focus mode, word wrap and adjustable font size.
- English and Portuguese UI.
- Accessibility settings for high contrast, reduced motion, underlined links and comfortable spacing.
- Keyboard-friendly tabs, outline and file list with visible focus states.
- Responsive layout with a mobile toolbar row, stacked panes and a full-screen preview on phones.
- Export to `.org`, standalone HTML and PDF, or print directly via the browser print pipeline.
- Installable PWA with an offline app shell and a production-only service worker.
- About dialog with version, license and source link.

## moderncv resumes

Set `#+LATEX_CLASS: moderncv` and org-editor renders a styled HTML resume. The banking style,
accent color, contact details and entry dates are derived from `#+LATEX_HEADER`.

```org
#+LATEX_CLASS: moderncv
#+LATEX_CLASS_OPTIONS: [11pt,a4paper,sans]
#+LATEX_HEADER: \moderncvstyle{banking}
#+LATEX_HEADER: \moderncvcolor{blue}
#+LATEX_HEADER: \phone[mobile]{+1 (555) 010-2030}
#+LATEX_HEADER: \email{name@example.com}
#+LATEX_HEADER: \social[linkedin]{your-handle}
```

<img src="docs/moderncv.png" alt="moderncv resume rendered in org-editor" width="100%" />

## Org-mode support

| Area | Supported |
| --- | --- |
| Structure | Headlines, TODO states, priorities, tags, comments, property drawers, `#+OPTIONS`, TOC |
| Inline | Emphasis, verbatim, code, links, images, sub/superscript, timestamps, statistics, footnotes, entities, macros |
| Blocks | `SRC`, `QUOTE`, `EXAMPLE`, `EXPORT`, generic blocks, affiliated captions and HTML attributes |
| Lists | Ordered, unordered, checkboxes, descriptive lists and nesting |
| Tables | Alignment rules, numeric columns and header separators |
| Export | Org, standalone HTML, PDF, print and copy-to-clipboard |

## References

- [Org mode](https://orgmode.org/)
- [Org mode manual](https://orgmode.org/manual/)
- [Org syntax reference](https://orgmode.org/worg/dev/org-syntax.html)
- [Org mode quickstart](https://orgmode.org/quickstart.html)

## Getting started

Requires Node.js 22 or later and GNU Make.

```bash
git clone https://github.com/lobovit/org-editor.git
cd org-editor
make install
make dev
```

Open <http://localhost:8080>.

See [CONTRIBUTING.md](CONTRIBUTING.md) for make targets, tests and commit conventions.
See [CHANGELOG.md](CHANGELOG.md) for changes.

## Deployment

The production build is static. The repository includes a multi-stage Docker image with nginx, a health endpoint, security headers and a GitHub Actions workflow that builds the image and smoke-tests it.

The included Pages workflow deploys to <https://lobovit.github.io/org-editor/> after CI succeeds. Enable Pages with Source set to GitHub Actions, then run `make publish` from `main`. GitHub Pages does not apply the nginx security headers.

See [DEPLOYMENT.md](DEPLOYMENT.md) for container, static hosting, GitHub Pages, PWA and security notes. A static deployment is production ready for a local-first editor; accounts and multi-device sync are out of scope.

## License

Released under the [GNU General Public License v3.0](LICENSE).
