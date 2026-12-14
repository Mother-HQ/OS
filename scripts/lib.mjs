// Shared helpers for Mother scripts.
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import YAML from 'yaml';

export const LEVELS = ['L0', 'L1', 'L2', 'L3'];
export const rank = (l) => LEVELS.indexOf(l);
export const maxLevel = (a, b) => (rank(a) >= rank(b) ? a : b);

// Glob to RegExp: supports **, *, ? and {a,b}. Paths use forward slashes.
export function globToRegExp(glob) {
  let re = '';
  for (let i = 0; i < glob.length; i++) {
    const c = glob[i];
    if (c === '*') {
      if (glob[i + 1] === '*') {
        const slash = glob[i + 2] === '/';
        re += slash ? '(?:.*/)?' : '.*';
        i += slash ? 2 : 1;
      } else re += '[^/]*';
    } else if (c === '?') re += '[^/]';
    else if (c === '{') {
      const end = glob.indexOf('}', i);
      const alts = glob.slice(i + 1, end).split(',').map((a) => a.replace(/[.+^$()|[\]\\]/g, '\\$&'));
      re += `(?:${alts.join('|')})`;
      i = end;
    } else re += c.replace(/[.+^$()|[\]\\]/g, '\\$&');
  }
  return new RegExp(`^${re}$`);
}

export const matchesAny = (path, globs = []) => globs.some((g) => globToRegExp(g).test(path));

export function loadRiskMap(file) {
  const map = YAML.parse(readFileSync(file, 'utf8'));
  if (!map || typeof map !== 'object' || !map.surfaces) throw new Error(`${file}: missing "surfaces"`);
  return map;
}

export function git(args, cwd = process.cwd()) {
  return execFileSync('git', args, { cwd, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
}

// Changed files between base and head: [{status, path, oldPath}]
export function changedFiles(base, head, cwd) {
  const out = git(['diff', '--name-status', '-M', `${base}...${head}`], cwd).trim();
  if (!out) return [];
  return out.split('\n').map((line) => {
    const [status, a, b] = line.split('\t');
    const s = status[0];
    return s === 'R' ? { status: 'R', path: b, oldPath: a } : { status: s, path: a };
  });
}

// Added lines per file (text after the leading '+').
export function addedLines(base, head, path, cwd) {
  try {
    const diff = git(['diff', '-U0', `${base}...${head}`, '--', path], cwd);
    return diff.split('\n').filter((l) => l.startsWith('+') && !l.startsWith('+++')).map((l) => l.slice(1));
  } catch { return []; }
}

export function fileAt(rev, path, cwd) {
  try { return git(['show', `${rev}:${path}`], cwd); } catch { return null; }
}
