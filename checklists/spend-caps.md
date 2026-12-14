# Spend-cap checklist (OS IN-01, IN-02, AI-20)

Run on day one of every project, on every new metered vendor, and whenever a plan changes. Bills fail before servers do: one stolen AI key cost a startup $82,314 in 48 hours (OS §3.14).

## For each metered vendor (hosting, database, AI, email, storage, CI, maps, search)
- [ ] Listed in `docs/vendors.md`: account owner, billing email, two people who can recover the account, plan, normal monthly spend.
- [ ] The **strongest spend stop the vendor offers** is on: a hard spending limit, a budget with automatic pause, a usage cap, or an AI organisation or workspace limit.
      Note: many cloud "budgets" only alert and do not stop spending. Treat those as alerts, not caps.
- [ ] Alerts at 50%, 75% and 100% go to **two people**.
- [ ] Before revenue: a hard cap. After revenue: a cap at a set multiple of normal spend, plus rate limits.
- [ ] MFA (passkey or hardware key; authenticator app at minimum) on the account.

## AI keys
- [ ] Keys are server-side only, one per environment and feature. No AI key in client code or the repo.
- [ ] App-side counters per user and globally, with a **kill switch** that stops AI calls without a deploy.
- [ ] Output-token and retry caps on every call.
- [ ] Each agent role has its own key with a monthly cap and alerts at 50% and 80%. Agents stop at 80% of a task budget.

## Endpoints that trigger paid work
- [ ] Rate-limited per user and per IP (sign-up, AI calls, email sends, file processing, search).

## Reviews
- [ ] Monthly 15–30 minute cost review: invoice vs forecast, top five lines, cost per user and per task, idle resources, price changes. Also run it on any spend alert.
- [ ] Unit-economics sheet recomputed on any price, model or plan change.
