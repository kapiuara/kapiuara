# visual-regression

Objective: CI compares screenshots of the demo catalog against committed baselines, so a CSS or token regression fails the PR. Branch `test/visual-regression`, single PR, runner Playwright `@playwright/test@1.63.0` in the official Docker image `mcr.microsoft.com/playwright:v1.63.0-noble` (same image locally and in CI, so baselines match).

## Specs

- S1 User request (verbatim, from the pending list): "Comparación de capturas en el CI (Playwright): suma navegadores y tiempo de CI, y prefiero que lo decidas vos." Decided by the user: do it.
- S2 Chromium only, one fixed viewport (1280x800), light theme for every catalog section, dark theme for a representative subset (shell, inputs, data table, dialogs, feedback). Deterministic: fixed clock (`page.clock`), animations disabled, fonts loaded (`document.fonts.ready`), dynamic regions masked only when unavoidable.
- S3 Runs against the built demo (`build:demo` + `vite preview`, strict port), not the dev server.
- S4 Baselines committed under `packages/ui/visual/__screenshots__/`; total size kept reasonable (viewport screenshots, not full page, unless a section needs it).
- S5 Scripts: `pnpm --filter @capy/ui test:visual` and `test:visual:update`, both running inside the pinned Docker image (documented); not part of `pnpm check`.
- S6 CI: separate `visual` job in `.github/workflows/ci.yml` using the same image as `container`, uploading the Playwright report as an artifact on failure; the existing `check` job unchanged. Actions pinned by commit SHA as in the existing workflow.
- S7 Docs: CLAUDE.md "Flujo de trabajo" and README explain how to run, update baselines, and that baselines are only regenerated inside the image.

## Tasks

- [x] T1 Playwright setup, specs, baselines (S2-S5) — route: delegated writer (parallel with props-docs) — commit 8520d90
- [x] T2 CI job (S6) and docs (S7) — route: delegated writer — commit `ci: agregar job de regresión visual y documentarlo` (see L3)

## Log

- L1 (2026-10-21) User: "hace toodo essto" over the pending list: "Comparación de capturas en el CI (Playwright): suma navegadores y tiempo de CI, y prefiero que lo decidas vos. … Documentación de props por componente … Pendientes chicos de CapyTree".
- L2 (2026-10-21) T1 done. `@playwright/test@1.63.0` (exact) in @capy/ui; `playwright.config.ts` (chromium, 1280x800, dsf 1, es-AR/UTC, reducedMotion, `toHaveScreenshot` animations disabled + caret hidden + maxDiffPixels 0, snapshots at `visual/__screenshots__/{arg}{ext}`, webServer = `build:demo` + `vite preview --strictPort` on 127.0.0.1:4174). `visual/catalog.spec.ts`: 54 catalog routes read from the text of `demo/catalog.tsx` (`visual/catalogRoutes.ts`, no import), light screenshot of `main.capy-content` per route, light+dark full-viewport shell, dark for inputs/campos, data/tabla, overlays/dialogos, feedback/toasts-alertas. Determinism: `page.clock.setFixedTime(2026-01-15T12:00Z)` (timers keep running so rAF/placement work), localStorage `capy:theme` + `capy:motion=reduced`, `emulateMedia`, `document.fonts.ready`; no masks needed. `visual/run.sh` (scripts `test:visual`, `test:visual:update`): in Docker as the host uid, copies the tree without node_modules/builds into the container, installs pnpm from `packageManager` + deps (store cached at `~/.cache/capy-visual/pnpm-store`), copies back report/results and (update) baselines; runs Playwright directly when `/ms-playwright` exists (inside the image). Evidence: update run 61 passed (60 PNGs, 3.0 MB, largest 109 KB); compare run 1: 61 passed, run 2: 61 passed (0 diffs); negative probe `--capy-primary` #5457e0→#e05454 fails dozens of screenshots (a 1-unit channel shift passes: default per-pixel threshold 0.2). `pnpm check`, `pnpm build`, `build:demo`: exit 0. No root-owned files left.
- L3 (2026-10-21) T2 done. `visual` job in `.github/workflows/ci.yml`: `container` = `mcr.microsoft.com/playwright@sha256:eff16c30e6f3f4af0a03fa4b706120d5e9b0891c344a27d64559aff5900a4a27 # v1.63.0-noble` with `--ipc=host`, checkout@v4 + pnpm/action-setup@v4 (Node from the image), `pnpm install --frozen-lockfile`, `pnpm --filter @capy/ui test:visual` (run.sh runs Playwright directly inside the image), uploads `visual-report` (playwright-report + test-results, 14 days) only on failure; `check` job unchanged. Docs: CLAUDE.md "Flujo de trabajo" (new bullet + CI bullet) and README "Regresión visual". Evidence: CI path simulated as root inside the digest-pinned image with a read-only mount: 61 passed; workflow YAML parses (jobs check, visual); final tree: `pnpm check` 0, `pnpm build` 0, `build:demo` 0, `test:visual` twice 0 (0 diffs).
