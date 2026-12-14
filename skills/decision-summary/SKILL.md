---
name: mother-decision-summary
description: Write the one-screen decision summary the founder approves L2 and L3 changes from. Use when a pull request is labelled risk:L2, risk:L3 or oracle-change, or when asked to prepare something for founder approval.
---

# Write a founder decision summary (OS §2.3, §7, template A6)

The founder decides from this summary, not from the code. It must fit on one phone screen and be answerable with yes or no.

1. Fill `templates/decision-summary.md` exactly. Every field is required; write "none" rather than leaving one out.
2. **Evidence, not claims.** Link the CI run, the tests added, any eval run with its pass rate, and the preview. Give numbers with their source. If a check was skipped, say so and why.
3. **Risk in plain words.** What can break, who is affected, and how it is undone: rollback, fix-forward, or a point-in-time restore with the timestamp to restore to.
4. **Cost.** Agent cost so far and any change to monthly running cost.
5. **Default if silent: HOLD.** Nothing merges without an explicit yes.
6. **Reviewer verdict.** Include the verdict of a review from a fresh session (a different model family where cheap). Disagreements between author and reviewer go to the founder as one yes/no question each.
7. Post the summary as the PR description's first section. Keep anything longer below a line labelled "Details".
