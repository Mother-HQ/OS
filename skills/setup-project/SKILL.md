---
name: mother-setup-project
description: Connect a new or existing repository to Mother. Use when the founder asks to adopt Mother, set up a project with Mother, or run the Mother gap assessment on a repo. Produces a gap report and one L2 pull request with the entry file, risk map, CI caller and guard hook.
---

# Set up a project on Mother (OS §9)

Work in the target repo on a new branch. Never push to the default branch and never change production. Everything you add goes into **one pull request at level L2**, which the founder approves.

## 1. Assess (read only)
Record answers in `docs/mother-gap-report.md`:
- **Stage**: idea, MVP, launch, growth or scale. **Type(s)**: SaaS, content/subscription, marketplace, fintech/ledger, AI product, e-commerce, mobile, internal tool.
- **Stack and commands**: language, framework, package manager, and the real install, typecheck, lint and fast-test commands (run them; note the time each takes).
- **Risk surfaces present** (OS §2.2): presentation, UI logic, server logic, schema/migrations, auth, money, messaging, AI behaviour, integrations/webhooks, dependencies, CI/agent config, mobile release, secrets. For each, list the real paths.
- **Gaps against the day-one defaults** for this stage and type (OS §3, "Day one" lines): spend caps on every metered vendor, secrets out of the repo, server-side authorisation, migrations as the only schema source, restores tested, CI on every push.
- **First five actions**, ordered by harm prevented per hour of work. Spend caps and agent permissions come first.

If something affects scope, money, data or anything irreversible and you cannot tell from the repo, ask the founder before going on.

## 2. Install (in the PR)
Copy from Mother (same version as the CI caller), filling every placeholder from step 1:
1. `templates/AGENTS.md` → `AGENTS.md`. Keep it under ~100–120 lines. If the repo already has an entry file, merge into it and keep only non-inferable content; point `CLAUDE.md` or other tool files to `AGENTS.md` instead of duplicating it.
2. `templates/risk-map.yaml` → `risk-map.yaml`. Replace the example globs with the real paths from step 1. Every surface present must map at least one path.
3. `templates/workflows/mother.yml` → `.github/workflows/mother.yml`, with the real commands. If the existing CI already runs typecheck, lint or tests, leave those inputs empty to avoid duplicate runs.
4. `hooks/pre-command-guard.mjs` → `.claude/hooks/mother-guard.mjs`, and merge `templates/claude-settings.json` into `.claude/settings.json` (keep existing settings). If the project has destructive commands it truly needs (for example deleting its own disposable test databases), list each exact command shape in `.claude/mother-guard-allow.json`; never a broad pattern.
5. Create `docs/decision-log.md`, `docs/adr/`, `docs/out-of-scope/`, `lessons/registry.yaml` (empty list) and `tasks/` if missing.

## 3. Prove it works (before asking for approval)
- Run `node .claude/hooks/mother-guard.mjs` with `{"tool_name":"Bash","tool_input":{"command":"rm -rf /"}}` on stdin: it must exit 2. A harmless command must exit 0.
- Run the classifier locally: `node <mother>/scripts/classify-risk.mjs --map risk-map.yaml --base origin/main --head HEAD`. It should report L2 for this PR (it touches CI and agent config).

## 4. Hand over
Open the PR with the label `risk:L2` and a decision summary from `templates/decision-summary.md`. Include the gap report's first five actions as proposed follow-up tasks. Do not start them until the founder approves.
