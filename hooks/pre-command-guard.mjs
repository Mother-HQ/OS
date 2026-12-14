#!/usr/bin/env node
// Mother pre-command guard (OS §6.3). Blocks destructive shell commands before an agent runs them.
// Claude Code PreToolUse hook: reads the hook JSON on stdin; exit 2 blocks and stderr is shown to the agent.
// Also usable as a library: import { check } from './pre-command-guard.mjs'.

import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const RULES = [
  {
    id: 'rm-recursive-outside-workspace',
    why: 'Recursive force-delete of a path outside the workspace, the home folder, the root or everything.',
    test: (c) => {
      const re = /\brm\s+((?:-{1,2}[\w-]+\s+)+)(.+)/g;
      let m;
      while ((m = re.exec(c))) {
        const flags = m[1];
        const recursive = /(^|\s)-[a-zA-Z]*[rR]|--recursive/.test(flags);
        const force = /(^|\s)-[a-zA-Z]*f|--force/.test(flags);
        if (!recursive || !force) continue;
        const targets = m[2].split(/[;&|]/)[0].trim().split(/\s+/);
        if (targets.some((t) => /^(\/|~|\$|\.\.?$|\*$|\.\.\/)/.test(t) || t.includes('/../'))) return true;
      }
      return false;
    },
  },
  {
    id: 'force-push-protected',
    why: 'Force-push to a protected branch (main, master, production, release).',
    test: (c) =>
      /\bgit\s+push\b[^;&|]*(--force\b|--force-with-lease\b|\s-f\b)[^;&|]*\b(main|master|production|prod|release)\b/.test(c) ||
      /\bgit\s+push\b[^;&|]*\s\+(main|master|production|prod|release)\b/.test(c),
  },
  {
    id: 'sql-destructive',
    why: 'Destructive SQL (DROP, TRUNCATE, or DELETE/UPDATE without WHERE). Schema changes go through reviewed migrations.',
    test: (c) => {
      const sqlish = /\b(psql|mysql|mariadb|sqlite3|sqlcmd|cockroach|supabase|prisma|drizzle-kit|turso|wrangler\s+d1)\b|-c\s+["']|--command/i.test(c);
      if (!sqlish) return false;
      if (/\b(DROP\s+(TABLE|DATABASE|SCHEMA|INDEX|VIEW|COLUMN)|TRUNCATE)\b/i.test(c)) return true;
      const stmts = c.split(/;/);
      return stmts.some((s) => /\b(DELETE\s+FROM|UPDATE\s+\w+\s+SET)\b/i.test(s) && !/\bWHERE\b/i.test(s));
    },
  },
  {
    id: 'db-reset',
    why: 'Database reset or force-push of schema that can wipe data.',
    test: (c) => /\b(supabase\s+db\s+reset|prisma\s+migrate\s+reset|prisma\s+db\s+push\b[^;&|]*--force-reset|rails\s+db:(drop|reset)|dropdb\b)/i.test(c),
  },
  {
    id: 'cloud-delete',
    why: 'Deleting or destroying cloud resources.',
    test: (c) =>
      /\bterraform\s+(destroy|apply\b[^;&|]*-destroy)/.test(c) ||
      /\bpulumi\s+destroy\b/.test(c) ||
      /\baws\s+\S+\s+(delete|terminate|rm|remove)[\w-]*/.test(c) ||
      /\baws\s+s3\s+rb\b/.test(c) ||
      /\bgcloud\b[^;&|]*\s(delete|destroy)\b/.test(c) ||
      /\baz\b[^;&|]*\s(delete|purge)\b/.test(c) ||
      /\bkubectl\s+delete\b/.test(c) ||
      /\bhelm\s+(uninstall|delete)\b/.test(c) ||
      /\bvercel\s+(rm|remove|project\s+rm|domains\s+rm)\b/.test(c) ||
      /\bsupabase\s+(projects\s+delete|branches\s+delete)\b/.test(c) ||
      /\b(fly|flyctl)\s+(apps\s+destroy|destroy|volumes\s+destroy)\b/.test(c) ||
      /\bheroku\s+(apps:destroy|pg:reset)\b/.test(c) ||
      /\bwrangler\s+(delete|d1\s+delete|r2\s+bucket\s+delete|kv\s+namespace\s+delete)\b/.test(c) ||
      /\bdoctl\b[^;&|]*\sdelete\b/.test(c) ||
      /\bgh\s+repo\s+delete\b/.test(c),
  },
  {
    id: 'credential-exfiltration',
    why: 'Reading credential files or sending secrets to the network.',
    test: (c) =>
      /(~|\$HOME|\/root|\/home\/[^/\s]+)\/\.(ssh|aws|gnupg|config\/gcloud|docker\/config\.json|npmrc|netrc)\b/.test(c) ||
      /\b(printenv|env|set)\b\s*\|\s*(curl|wget|nc|ncat|socat)\b/.test(c) ||
      /\b(curl|wget)\b[^;&|]*(--data(-binary|-raw)?|-d|-F|--upload-file|-T)\s*@?\S*(\.env\b|id_rsa|id_ed25519|credentials|\.pem\b)/.test(c) ||
      /\bcat\b[^;&|]*\.env\b[^;&|]*\|\s*(curl|wget|nc)\b/.test(c),
  },
  {
    id: 'disk-and-system',
    why: 'Disk wipe, filesystem formatting, fork bomb or world-writable system paths.',
    test: (c) =>
      /\bmkfs(\.\w+)?\b/.test(c) ||
      /\bdd\b[^;&|]*\bof=\/dev\//.test(c) ||
      /:\(\)\s*\{\s*:\|:&\s*\};:/.test(c) ||
      /\bchmod\s+-R\s+777\s+\//.test(c) ||
      /\bchown\s+-R\b[^;&|]*\s\/(\s|$)/.test(c),
  },
  {
    id: 'git-history-destruction',
    why: 'Deleting remote branches or tags on a protected branch, or rewriting shared history.',
    test: (c) =>
      /\bgit\s+push\b[^;&|]*(--delete\s+|\s:)(main|master|production|prod|release)\b/.test(c) ||
      /\bgit\s+push\b[^;&|]*--mirror\b/.test(c) ||
      /\bgit\s+filter-(branch|repo)\b/.test(c),
  },
];

export function check(command) {
  if (typeof command !== 'string' || !command.trim()) return { blocked: false, hits: [] };
  const normalised = command.replace(/\\\n/g, ' ');
  const hits = RULES.filter((r) => {
    try { return r.test(normalised); } catch { return false; }
  }).map((r) => ({ id: r.id, why: r.why }));
  return { blocked: hits.length > 0, hits };
}

function main() {
  let input = '';
  try { input = readFileSync(0, 'utf8'); } catch { process.exit(0); }
  let payload;
  try { payload = JSON.parse(input); } catch { process.exit(0); } // not our format: fail open on parse, never on match
  const tool = payload.tool_name || payload.toolName || '';
  if (tool && !/^(Bash|PowerShell|shell|run_shell_command|exec)$/i.test(tool)) process.exit(0);
  const command = payload.tool_input?.command ?? payload.toolInput?.command ?? payload.command ?? '';
  const { blocked, hits } = check(command);
  if (!blocked) process.exit(0);
  const lines = hits.map((h) => `- ${h.id}: ${h.why}`).join('\n');
  process.stderr.write(
    `Blocked by Mother pre-command guard (OS §6.3).\n${lines}\n` +
      `Do not retry or work around this. If the action is truly needed, stop and ask the founder with a decision summary (templates/decision-summary.md).\n`
  );
  process.exit(2);
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) main();
