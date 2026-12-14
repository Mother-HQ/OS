import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import YAML from 'yaml';
import { globToRegExp } from '../scripts/lib.mjs';
import { classifyFiles } from '../scripts/classify-risk.mjs';
import { inspect, countAsserts } from '../scripts/test-integrity.mjs';

const map = YAML.parse(readFileSync(new URL('../templates/risk-map.yaml', import.meta.url), 'utf8'));

test('globs', () => {
  assert.ok(globToRegExp('**/*.css').test('a/b/c.css'));
  assert.ok(globToRegExp('**/*.css').test('c.css'));
  assert.ok(globToRegExp('migrations/**').test('migrations/2026/01_init.sql'));
  assert.ok(!globToRegExp('src/*.ts').test('src/a/b.ts'));
  assert.ok(globToRegExp('**/*.{ts,tsx}').test('x/y.tsx'));
});

const cls = (files, added = {}) => classifyFiles(map, files, (p) => added[p] || []);

test('presentation only is L0', () => assert.equal(cls([{ status: 'M', path: 'public/logo.svg' }, { status: 'M', path: 'docs/x.md' }]).level, 'L0'));
test('unmapped is L1', () => assert.equal(cls([{ status: 'M', path: 'src/lib/format.ts' }]).level, 'L1'));
test('highest surface wins', () => assert.equal(cls([{ status: 'M', path: 'docs/a.md' }, { status: 'M', path: 'src/billing/charge.ts' }]).level, 'L2'));
test('destructive migration escalates to L3', () =>
  assert.equal(cls([{ status: 'A', path: 'migrations/0042.sql' }], { 'migrations/0042.sql': ['ALTER TABLE users DROP COLUMN email;'] }).level, 'L3'));
test('additive migration stays L2', () =>
  assert.equal(cls([{ status: 'A', path: 'migrations/0043.sql' }], { 'migrations/0043.sql': ['ALTER TABLE users ADD COLUMN plan text;'] }).level, 'L2'));
test('float money escalates to L3', () =>
  assert.equal(cls([{ status: 'M', path: 'src/billing/total.ts' }], { 'src/billing/total.ts': ['const t = parseFloat(x)'] }).level, 'L3'));
test('new test file is not an oracle change', () => {
  const r = cls([{ status: 'A', path: 'src/a.test.ts' }]);
  assert.equal(r.oracle.length, 0);
});
test('modified test file is an oracle change (L2)', () => {
  const r = cls([{ status: 'M', path: 'src/a.test.ts' }]);
  assert.deepEqual(r.oracle, ['src/a.test.ts']);
  assert.equal(r.level, 'L2');
});
test('risk map and CI changes are L2', () => assert.equal(cls([{ status: 'M', path: '.github/workflows/ci.yml' }]).level, 'L2'));

const io = (oldSrc, newSrc, added = []) => ({
  getOld: () => oldSrc, getNew: () => newSrc, getAdded: () => added,
  oracleGlobs: map.surfaces.oracle.globs, testGlobs: ['**/*.test.*'],
});
test('counts assertions', () => assert.equal(countAsserts('expect(a).toBe(1); expect(b).toBe(2); assert.equal(c, 3)'), 3));
test('flags assertion drop', () => {
  const f = inspect([{ status: 'M', path: 'a.test.ts' }], io('expect(1);expect(2);', 'expect(1);'));
  assert.equal(f[0].signal, 'assertion_count_drop');
});
test('flags added skip', () => {
  const f = inspect([{ status: 'M', path: 'a.test.ts' }], io('expect(1);', 'expect(1);', ["it.skip('x', () => {})"]));
  assert.ok(f.some((x) => x.signal === 'skip_or_only_added'));
});
test('flags deleted test', () => assert.equal(inspect([{ status: 'D', path: 'a.test.ts' }], io('', ''))[0].signal, 'test_deleted'));
test('new tests are clean', () => assert.equal(inspect([{ status: 'A', path: 'b.test.ts' }], io(null, 'expect(1)', ['expect(1)'])).length, 0));
test('more assertions are clean', () => assert.equal(inspect([{ status: 'M', path: 'a.test.ts' }], io('expect(1);', 'expect(1);expect(2);')).length, 0));
test('changed fixture flags', () =>
  assert.equal(inspect([{ status: 'M', path: 'tests/fixtures/prices.json' }], io('{"a":1}', '{"a":2}'))[0].signal, 'expected_value_changed'));
