# Changelog

## Unreleased
- Front-end skill `dashboard-grid`: the notes on, and every mention of, the outside product its behaviour was modelled on are removed, on the owner's instruction of 31 Dec 2026. No code or behaviour changed.

## v0.3.0 — 2026-12-15
- Front-end skill `dashboard-grid`: drag, resize, hide, lock and save terminal panels, on react-grid-layout 2.4.0, with a browser test.

## v0.2.0 — 2026-12-14
- Front-end effects skills: glow-mark-signin, daylight-globe, magnetic-3d-grid, telescope-zoom, scroll-story, plus the rules every moving effect must meet.

## v0.1.2 — 2026-12-14
- Command guard: optional project allowlist, `.claude/mother-guard-allow.json`. Each entry names one rule and a pattern that must match the whole command, so a chained command is still checked. Broken, too-broad (`.*`) or unknown-rule entries allow nothing. Found in UNAVI's shadow run: the guard would stop the clean-up of disposable test databases.
- `check(command, allow)` takes the allowlist; new `loadAllow(projectDir)`. 82 tests.

## v0.1.1 — 2026-12-14
- Projects pin an exact release tag (`@v0.1.1`); the moving `v0.1` tag is dropped. The v0.1.0 CI template pointed at `@v0.1`, which does not exist.
- `mother-ref` is now a required input of the fast-lane workflow, so it cannot drift from the `uses:` tag.

## v0.1.0 — 2026-12-14
First release (week-1 scope of OS §10).
- Full operating system text, v1.1, in `docs/OS.md`.
- Reusable fast-lane CI workflow: risk classification, test-integrity check, checksum-verified secret scan (gitleaks 8.30.1), project typecheck, lint and fast tests. Actions pinned by commit SHA.
- Risk classifier and test-integrity scripts, with 77 tests.
- Pre-command guard hook for Claude Code.
- Skills: setup-project, classify-risk, decision-summary.
- Templates from the OS appendix, CI caller, Claude Code settings, spend-cap checklist.
