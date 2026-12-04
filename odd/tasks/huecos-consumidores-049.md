# Gaps found by three real consumers (0.49.0)

Objective: close the gaps found while building three real consumers (a wiki, a portal, a legal-texts
app), each with its test, and prepare `@kapiuara/ui` 0.49.0 (tokens minor if tokens change). Branch
`feat/huecos-consumidores`, delivery `ask-on-risk`, runner `pnpm check` plus `test:visual`.

## Specs

- **S0** (user, verbatim) «fijate si hay algo que podamos mejorar de kapiuara de paso con todo esto
  que estás viendo ahora». Scope: gaps 1–10 below; 11+ only if cheap, otherwise listed.
- **S1** `KapiRoot fullscreen` + `KapiAppFrame layout="fixed"`: the page scrolls (wheel/End) and
  nothing is clipped, at 360 and 1366.
- **S2** `KapiHighlight` matches accent- and case-insensitively, and has a per-word mode.
- **S3** `KapiCodeBlock`'s `<pre>` is keyboard-reachable with an accessible name when it overflows.
- **S4** A `--kapi-code-*` syntax palette in `@kapiuara/tokens`, dark overrides, AA on the code
  background.
- **S5** `KapiContextSlot`'s resize handle does not precede the panel content in Tab order; the
  `KapiAppBar.leading` / `KapiContextSlot` docs agree with the real behaviour.
- **S6** `KapiAppLauncher` has `loading` and `error` states, labels via the locale registry.
- **S7** A shared error-with-retry state.
- **S8** `KapiButton` full-width option.
- **S9** `as` prop on `KapiStack`, `KapiCluster`, `KapiTitle`.
- **S10** `KapiAlert tone="neutral"` and `KapiButton variant="link"`.
- **S11** Later items (listed with a one-line design unless cheap).

## Tasks

| ID  | Specs | What                          | Route  | Status                    |
| --- | ----- | ----------------------------- | ------ | ------------------------- |
| T1  | S1    | Fullscreen root + fixed frame | inline | done fad40f0              |
| T2  | S2    | Highlight normalization/words | inline | done 67494d0              |
| T3  | S3    | CodeBlock focusable pre       | inline | done 3cc310e              |
| T4  | S4    | Code token palette            | inline | done 3fe50e1              |
| T5  | S5    | ContextSlot handle + docs     | inline | done a1742c3              |
| T6  | S6    | AppLauncher loading/error     | inline | done 1238268              |
| T7  | S7    | Error-with-retry state        | inline | done 769448a              |
| T8  | S8    | Button full width             | inline | done 9603b4a              |
| T9  | S9    | `as` on Stack/Cluster/Title   | inline | done ab65299              |
| T10 | S10   | Alert neutral, Button link    | inline | done 9603b4a, de48b3f     |
| T11 | S0    | Release 0.49.0                | inline | done 5064f03 (not tagged) |

## Log

- **L1** (user, verbatim) «fijate si hay algo que podamos mejorar de kapiuara de paso con todo esto
  que estás viendo ahora».
- **L2** RED observed before each fix: the T1 and T2 tests failed on the base (`check0`); T3, T4, T5,
  T7 and T9 failed before their implementation; T6, T8 and T10 were written first and observed red
  by stashing the implementation (9 failures), then green.
- **L3** T1 verified in Chromium with the source CSS and a 150-paragraph page: before, the document
  measured the window (760px, `scrollY` 0 after End and wheel, the last line unreachable); after, it
  measured 5842px and the last line was on screen, at 360 and at 1366.
- **L4** S11 (later): `KapiGrid` already takes columns by minimum width (`min`), nothing to add.
  The rest is listed with a design in the final report, not built.
- **L5** `test:visual` caught a regression in T1: with `:has(.kapi-frame--fijo)` a fixed frame
  inside a `KapiShell` page (demo `estructura/marco-app`) grew the shell root and pushed its bottom
  bar off screen at 390px. Scoped to a direct child (`:has(> .kapi-frame--fijo)`), pinned in the
  test, re-verified in Chromium (fixed page still scrolls to the end at 360 and 1366).
- **L6** Package ceilings: `kapi.css` 43,395 and `index.js` 8,253 bytes gzip passed 42,900 and
  8,250; raised to 44,700 and 8,500 in their own commit, pending the owner's decision.
- **L7** Gates: `pnpm check` green (one pre-existing lint warning in `KapiTable.tsx`), build and
  `check:package` green, `test:visual` 495 passed after `test:visual:update`.
