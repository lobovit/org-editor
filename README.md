<div align="center">

# OrgEdit

**A StackEdit-style Org-mode editor that runs entirely in your browser.**

![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white)
![Vue 3](https://img.shields.io/badge/Vue_3-42B883?style=flat-square&logo=vuedotjs&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-646CFF?style=flat-square&logo=vite&logoColor=white)
![CodeMirror 6](https://img.shields.io/badge/CodeMirror_6-D30707?style=flat-square)
![Playwright](https://img.shields.io/badge/Tested_with-Playwright-2EAD33?style=flat-square&logo=playwright&logoColor=white)

<img src="docs/screenshot.png" alt="OrgEdit editor with live Org-mode preview" width="100%" />

</div>

OrgEdit is a local-first Org-mode editor inspired by StackEdit. Write Org in a CodeMirror
editor and see a semantic HTML preview update beside it. Files live in `localStorage`; no
account, backend, or TeX installation is required.

## Features

- Live split view with synchronized scrolling.
- CodeMirror 6 editor with Org syntax highlighting and toolbar formatting.
- Org parser and HTML writer covering headings, lists, tables, blocks, links, footnotes and more.
- Native `moderncv` rendering for resumes, including contact macros and date alignment.
- File explorer with automatic local persistence.
- Outline panel, document statistics, task counters and automatic TOC.
- Light/dark themes, focus mode, word wrap and adjustable font size.
- English and Portuguese UI.
- Export to `.org`, standalone HTML and PDF (vector text via the browser print dialog).

## moderncv resumes

Set `#+LATEX_CLASS: moderncv` and OrgEdit renders a styled HTML resume. The banking style,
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

<img src="docs/moderncv.png" alt="moderncv resume rendered in OrgEdit" width="100%" />

## Org-mode support

| Area | Supported |
| --- | --- |
| Structure | Headlines, TODO states, priorities, tags, comments, property drawers, `#+OPTIONS`, TOC |
| Inline | Emphasis, verbatim, code, links, images, sub/superscript, timestamps, statistics, footnotes, entities, macros |
| Blocks | `SRC`, `QUOTE`, `EXAMPLE`, `EXPORT`, generic blocks, affiliated captions and HTML attributes |
| Lists | Ordered, unordered, checkboxes, descriptive lists and nesting |
| Tables | Alignment rules, numeric columns and header separators |
| Export | Org, standalone HTML, PDF and copy-to-clipboard |

## Getting started

Requires Node.js 20 or later and GNU Make.

```bash
git clone https://github.com/lobovit/org-editor.git
cd org-editor
make install
make dev
```

Open <http://localhost:8080>.

## Make targets

Run `make help` to list the available targets.

| Target | Description |
| --- | --- |
| `make install` | Install dependencies |
| `make dev` | Start the Vite development server |
| `make build` | Type-check and build for production |
| `make preview` | Preview the production build |
| `make typecheck` | Run TypeScript type checking |
| `make quality` | Type-check and enforce the complexity budget |
| `make complexity` | Report top functions by cognitive complexity |
| `make test` | Run parser regression cases |
| `make e2e` | Run Playwright end-to-end tests |
| `make e2e-ui` | Run Playwright in UI mode |
| `make e2e-install` | Install Chromium for Playwright |
| `make clean` | Remove build and test artifacts |
