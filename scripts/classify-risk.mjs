#!/usr/bin/env node
// Mother risk classifier (OS §2.1–2.2). Computes the change level L0–L3 from the repo's risk-map.yaml.
// The computed level is a floor: a PR may declare a higher level, never a lower one.
// Usage: node classify-risk.mjs --map risk-map.yaml --base <sha> --head <sha> [--declared L1] [--json]
import { appendFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { LEVELS, rank, maxLevel, matchesAny, loadRiskMap, changedFiles, addedLines } from './lib.mjs';

export function classifyFiles(map, files, getAdded = () => []) {
  const surfaces = Object.entries(map.surfaces).filter(([, s]) => !s.modifier);
  const oracle = map.surfaces.oracle;
  const result = { level: 'L0', files: [], oracle: [] };
  for (const f of files) {
    const hits = [];
    let level = null;
    for (const [name, s] of surfaces) {
      if (!matchesAny(f.path, s.globs) && !(f.oldPath && matchesAny(f.oldPath, s.globs))) continue;
      let l = s.level;
      let reason = name;
      if (s.escalate_to && s.content?.length) {
        const added = getAdded(f.path);
        const pat = s.content.find((p) => { try { return added.some((line) => new RegExp(p, 'i').test(line)); } catch { return false; } });
        if (pat) { l = s.escalate_to; reason = `${name} (content: ${pat})`; }
      }
      if (s.escalate_to && f.status === 'D' && name !== 'dependencies') { l = s.escalate_to; reason = `${name} (deleted)`; }
      hits.push(reason);
      level = level ? maxLevel(level, l) : l;
    }
    if (!level) { level = map.default_unmapped || 'L1'; hits.push('unmapped'); }
    if (oracle && ['M', 'D', 'R'].includes(f.status) && matchesAny(f.oldPath || f.path, oracle.globs)) {
      result.oracle.push(f.path);
      level = maxLevel(level, 'L2');
      hits.push('oracle (modified or deleted)');
    }
    result.files.push({ path: f.path, status: f.status, level, surfaces: hits });
    result.level = maxLevel(result.level, level);
  }
  return result;
}

function args(argv) {
  const o = {};
  for (let i = 2; i < argv.length; i++) {
    const k = argv[i].replace(/^--/, '');
    const v = argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[++i] : true;
    o[k] = v;
  }
  return o;
}

function main() {
  const a = args(process.argv);
  const map = loadRiskMap(a.map || 'risk-map.yaml');
  const base = a.base || 'origin/main';
  const head = a.head || 'HEAD';
  const files = changedFiles(base, head);
  const res = classifyFiles(map, files, (p) => addedLines(base, head, p));
  const declared = typeof a.declared === 'string' && LEVELS.includes(a.declared) ? a.declared : null;

  const lines = [
    `## Mother risk level: **${res.level}**${declared ? ` (declared ${declared})` : ''}`,
    res.oracle.length ? `**Oracle change:** ${res.oracle.join(', ')}. It must be its own PR, and the founder approves it.` : '',
    '',
    '| File | Status | Level | Surfaces |',
    '|---|---|---|---|',
    ...res.files.map((f) => `| ${f.path} | ${f.status} | ${f.level} | ${f.surfaces.join('; ')} |`),
    '',
    rank(res.level) >= 2 ? 'L2/L3: founder approval required (attach a decision summary, templates/decision-summary.md).' : '',
  ].filter((l) => l !== null);
  const md = lines.join('\n');
  if (a.json) console.log(JSON.stringify({ ...res, declared }, null, 2));
  else console.log(md);
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, md + '\n');
  if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `level=${res.level}\noracle=${res.oracle.length > 0}\n`);

  if (declared && rank(declared) < rank(res.level)) {
    console.error(`Declared ${declared} is lower than computed ${res.level}. The computed level is a floor (OS §2.1).`);
    process.exit(1);
  }
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) main();
