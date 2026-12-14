- id: LES-NNN
  trigger: escaped-defect | rescue | invariant | reviewer-catch | repeat-comment | near-miss
  severity: SEV1 | SEV2 | SEV3
  goal_vs_result: ""
  factors: ["", ""]                 # ≥2; never "model error" alone
  defences_missed: ""
  rung: 1-6                         # rung 6 needs reason_rungs_1_5_infeasible
  mechanism: "<path or rule id>"
  verified: "<CI run: fails before fix, passes after>"
  scope: local | stack | domain | universal
  applies_if: "uses Postgres"
  owner: ""
  created: YYYY-MM-DD
  last_triggered:
  review_by: YYYY-MM-DD
  status: active | retired          # never retire a silent SEV1 guard for not firing
