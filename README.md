# Mother

The operating system for online businesses built mostly by AI agents. Projects point here for guidance and pin a version.

Mother works by **enforcing** more than instructing: shared CI checks and agent hooks block the mistakes, a few small skills run the recurring procedures, and the full rules live in [`docs/OS.md`](docs/OS.md) for people to read. Agents load only the section a task needs.

## What is here (v0.1.x)

| Path | What it does | OS section |
|---|---|---|
| `.github/workflows/fast-lane.yml` | Reusable CI: risk level, test-integrity check, secret scan, then the project's typecheck, lint and fast tests | §2.3–2.4 |
| `scripts/classify-risk.mjs` | Computes the change level L0–L3 from the project's `risk-map.yaml`. The computed level is a floor | §2.1–2.2 |
| `scripts/test-integrity.mjs` | Fails a PR that deletes tests, drops assertions, adds skips or changes fixtures, unless it is a separate `oracle-change` PR | TS-03 |
| `hooks/pre-command-guard.mjs` | Agent hook that blocks destructive shell commands before they run. A project can allow exact commands it needs in `.claude/mother-guard-allow.json` (one rule and a whole-command pattern per entry; changing the file is L2) | §6.3 |
| `skills/` | `mother-setup-project`, `mother-classify-risk`, `mother-decision-summary` | §9, §2, §7 |
| `templates/` | AGENTS.md, risk-map.yaml, CI caller, Claude Code settings, task card, ADR, lesson, rejected idea, decision summary, continuity plan | Appendix |
| `checklists/spend-caps.md` | Day-one spend stops and alerts | §3.14 |
| `docs/OS.md` | The full operating system, v1.1 | all |

## Connect a project
Run the **mother-setup-project** skill in the project repo, or do it by hand:
1. Copy `templates/AGENTS.md` and `templates/risk-map.yaml` to the repo root and fill them in.
2. Copy `templates/workflows/mother.yml` to `.github/workflows/` and set the project's commands.
3. Copy `hooks/pre-command-guard.mjs` to `.claude/hooks/mother-guard.mjs` and merge `templates/claude-settings.json` into `.claude/settings.json`.
4. Open it as one pull request labelled `risk:L2` for founder approval.

Pull-request labels the checks read: `risk:L0`…`risk:L3` (declared level; may only raise the computed one) and `oracle-change` (a separate, founder-approved PR that changes tests or fixtures).

## Versions
Projects pin an exact release tag, for example `@v0.1.1`, in both the workflow `uses:` line and `mother-ref`. There are no moving tags: a project gets a new Mother release only when it upgrades. Upgrading Mother in a project is an L2 change the founder approves. Every release is listed in [CHANGELOG.md](CHANGELOG.md).

## Agent tools other than Claude Code
The guard is written for Claude Code's `PreToolUse` hook and reads the command from the hook's JSON. Other agents (Codex, Gemini CLI, Copilot) need an adapter for their own hook or rules format; until one ships, run those agents only in containers without production credentials (OS §6.3). Skills use the open `SKILL.md` format.

## Rules for changing Mother
Every addition must beat no addition (OS §5.1): a new skill, instruction or check stays only if a small test shows it helps. The whole repo follows its own risk levels; changes to `hooks/`, `scripts/` or `.github/` are L2.
