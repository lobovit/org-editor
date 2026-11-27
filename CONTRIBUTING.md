# Contributing to org-editor

## Requirements

- Node.js 22 or later
- GNU Make
- Chromium for Playwright (`make e2e-install` installs it)

## Setup

```bash
git clone https://github.com/lobovit/org-editor.git
cd org-editor
make install
make dev
```

Open <http://localhost:8080>.

## Make targets

Run `make help` for the short list.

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
| `make publish` | Validate `main` and push to deploy GitHub Pages |
| `make clean` | Remove build and test artifacts |

## Tests and quality

Run the relevant checks before opening a pull request.

```bash
make quality
make test
make e2e
```

- `make test` runs parser regression cases. Add a case to `scripts/parser-cases.ts` for every parser or writer change.
- `make e2e` runs Playwright. Use `data-testid` selectors and seed deterministic workspaces instead of relying on sample files.
- `make quality` runs the strict TypeScript check and the cognitive-complexity budget. Keep functions at or below 15; `make complexity` reports the current outliers.
- Cover both languages and both themes when changing UI.
- Accessibility: keep controls keyboard reachable, add accessible names to icon-only buttons, and verify focus, high contrast and reduced motion.
- Check phone and tablet widths when changing layout; keep the toolbar reachable and avoid horizontal overflow.
- Parser changes must handle malformed input without hanging or throwing.

## Code conventions

- TypeScript strict mode: avoid `any`; prefer `unknown` and narrowing. Model variants with discriminated unions.
- Use `import type` for type-only imports.
- Keep `src/org` free of DOM and Vue so the parser runs in Node tests.
- Every user-visible string goes through `t()`; update both `en` and `pt` in `src/i18n/index.ts`.
- Preserve Org semantics. Follow go-org and GNU Org-mode behavior when in doubt.
- Text is escaped by the writer. Raw HTML is only allowed through Org escape hatches: `#+HTML`, `#+BEGIN_EXPORT html` and `@@html:…@@`.

## Commit messages

Use [Conventional Commits](https://www.conventionalcommits.org/), terse and exact. Explain why over what.

- Format: `<type>(<scope>): <imperative summary>`; the scope is optional.
- Types: `feat`, `fix`, `refactor`, `perf`, `docs`, `test`, `chore`, `build`, `ci`, `style`, `revert`.
- Imperative mood: "add", "fix", "remove", not "added", "adds" or "adding".
- Subject at or below 50 characters when possible, hard cap 72. No trailing period.
- Add a body only for non-obvious reasons, breaking changes, migration notes or linked issues.
- Wrap the body at 72 characters, use `-` bullets, and put `Closes #42` or `Refs #17` at the end.
- A body is required for breaking changes, security fixes, data migrations and reverts.
- Do not use "This commit does X", first person, emoji or AI attribution.

```text
feat(editor): add PDF export via print pipeline

PDF keeps text selectable and avoids an HTML-to-canvas dependency.
```

```text
feat(org)!: rename moderncv renderer entry point

BREAKING CHANGE: embedders must import renderModerncv from src/org/moderncv.
```

Commit conventions adapted from the [caveman-commit](https://www.skills.sh/juliusbrussee/caveman/caveman-commit) skill.

## Pull requests

- Keep the change focused.
- Explain the problem and the chosen approach.
- Link related issues and include tests for behavior changes.

## License

By contributing, you agree that your contributions are licensed under the GPL-3.0-only. See [LICENSE](LICENSE).
