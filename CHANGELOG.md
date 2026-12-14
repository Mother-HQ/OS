# Changelog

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
