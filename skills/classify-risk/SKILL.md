---
name: mother-classify-risk
description: Decide the Mother risk level (L0–L3) of a change and what it needs before merge. Use before opening a pull request, when asked "what level is this change", or when CI's computed level and the declared level disagree.
---

# Classify a change (OS §2)

1. **Compute.** If the repo has `risk-map.yaml`, run:
   `node <mother>/scripts/classify-risk.mjs --map risk-map.yaml --base origin/main --head HEAD`
   Otherwise classify by hand from the surfaces in OS §2.2. The highest surface touched wins.
2. **Raise, never lower.** The computed level is a floor. Raise it if the change is riskier than the map can see (for example a config change that alters money handling). Declare the level as a PR label `risk:L0`…`risk:L3`.
3. **Split before you ship.** If one PR mixes an L3 part with low-risk work, split it so the low-risk part can merge on its own. Any change to existing tests, fixtures, snapshots, eval sets, specs or the risk map is an **oracle change**: it goes in its own PR labelled `oracle-change`.
4. **Attach what the level requires** (OS §2.3):
   - **L0** (presentation): green fast lane; screenshots for UI.
   - **L1** (standard logic): tests for new behaviour; one review from a fresh agent session.
   - **L2** (sensitive, reversible): the above plus the full suite at merge, a preview or flag, and a **founder decision summary** (`templates/decision-summary.md`).
   - **L3** (one-way door: destructive migration, auth model, money semantics, bulk sends, secrets): the above plus two review passes, a written rollback or fix-forward plan, and explicit founder approval.
5. **Never** weaken a test to make CI pass. If a test conflicts with the spec, log it in `docs/CONFLICTS.md` and stop.
