#!/usr/bin/env node
// Mother test-integrity check (OS TS-03, §2.3). Flags changes that weaken the tests that judge the code:
// deleted test files, fewer assertions, newly skipped or focused tests, changed expected values in fixtures/snapshots.
// Adding new tests is never flagged. A PR with flags must carry the label "oracle-change" (its own, founder-approved PR);
// with that label the check reports instead of failing.
// Usage: node test-integrity.mjs --map risk-map.yaml --base <sha> --head <sha> [--labels "a,b"]
import { appendFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { loadRiskMap, changedFiles, fileAt, matchesAny, addedLines } from './lib.mjs';

const ASSERT = /\b(expect|assert\w*|should|t\.(is|ok|deepEqual|equal|true|false|throws))\s*[.(]|\bassert\b|\bself\.assert\w+\(|\brequire\.(Equal|True|NoError)\(/g;
const SKIP = /(\b(it|test|describe)\.(skip|only|todo)\s*\(|\b(xit|xdescribe|fit|fdescribe)\s*\(|@pytest\.mark\.(skip|xfail)|\bt\.Skip\(|@Disabled\b|@Ignore\b|\.skip\(\s*\))/;

export const countAsserts = (src) => (src ? (src.match(ASSERT) || []).length : 0);

export function inspect(files, { getOld, getNew, getAdded, oracleGlobs, testGlobs }) {
  const flags = [];
  for (const f of files) {
    const p = f.path;
    const isTest = matchesAny(f.oldPath || p, testGlobs);
    const isOracle = matchesAny(f.oldPath || p, oracleGlobs);
    if (!isTest && !isOracle) continue;
    if (f.status === 'A') {
      const added = getAdded(p);
      if (added.some((l) => SKIP.test(l))) flags.push({ path: p, signal: 'skip_or_only_added' });
      continue; // new tests are never an oracle change
    }
    if (f.status === 'D') { flags.push({ path: p, signal: isTest ? 'test_deleted' : 'oracle_file_deleted' }); continue; }
    const before = getOld(f.oldPath || p);
    const after = getNew(p);
    if (isTest) {
      const b = countAsserts(before), a = countAsserts(after);
      if (a < b) flags.push({ path: p, signal: 'assertion_count_drop', detail: `${b} → ${a}` });
      if (getAdded(p).some((l) => SKIP.test(l))) flags.push({ path: p, signal: 'skip_or_only_added' });
    }
    if (isOracle && !isTest && before !== after) flags.push({ path: p, signal: 'expected_value_changed' });
  }
  return flags;
}

function args(argv) {
  const o = {};
  for (let i = 2; i < argv.length; i++) {
    const k = argv[i].replace(/^--/, '');
    o[k] = argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[++i] : true;
  }
  return o;
}

function main() {
  const a = args(process.argv);
  const map = loadRiskMap(a.map || 'risk-map.yaml');
  const base = a.base || 'origin/main';
  const head = a.head || 'HEAD';
  const oracleGlobs = map.surfaces.oracle?.globs || [];
  const testGlobs = map.tests?.globs || ['**/*.test.*', '**/*.spec.*', '**/test_*.py', '**/*_test.py', '**/*_test.go', 'tests/**', 'test/**', '__tests__/**', '**/__tests__/**'];
  const flags = inspect(changedFiles(base, head), {
    getOld: (p) => fileAt(base, p),
    getNew: (p) => fileAt(head, p),
    getAdded: (p) => addedLines(base, head, p),
    oracleGlobs, testGlobs,
  });
  const labels = String(a.labels || '').split(',').map((s) => s.trim());
  const approvedOracle = labels.includes('oracle-change');
  const md = flags.length
    ? [`## Mother test integrity: ${flags.length} flag(s)${approvedOracle ? ' (oracle-change PR: reporting only)' : ''}`, '', '| File | Signal | Detail |', '|---|---|---|',
       ...flags.map((f) => `| ${f.path} | ${f.signal} | ${f.detail || ''} |`)].join('\n')
    : '## Mother test integrity: no weakening found';
  console.log(md);
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, md + '\n');
  if (flags.length && !approvedOracle) {
    console.error('Tests or fixtures were weakened. Move these changes into a separate PR labelled "oracle-change" for founder approval, or restore them (OS TS-03).');
    process.exit(1);
  }
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) main();
