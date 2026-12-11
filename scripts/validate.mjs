#!/usr/bin/env node
// Checks every skills/<name>/SKILL.md (frontmatter, name = folder, a specific
// "Use when ..." description, a title, at least one ## section, referenced files exist),
// the plugin manifests, and that hooks/hooks.json points at scripts that exist.
import { readdirSync, readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const repo = new URL('../', import.meta.url).pathname;
const root = join(repo, 'skills');
const errors = [];
const names = readdirSync(root, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name);

for (const name of names) {
  const file = join(root, name, 'SKILL.md');
  if (!existsSync(file)) { errors.push(`${name}: missing SKILL.md`); continue; }
  const text = readFileSync(file, 'utf8');
  const fm = text.match(/^---\n([\s\S]*?)\n---\n/);
  if (!fm) { errors.push(`${name}: missing frontmatter`); continue; }
  const field = (k) => fm[1].match(new RegExp(`^${k}:\\s*(.+)$`, 'm'))?.[1].trim();
  const fmName = field('name');
  const description = field('description');
  if (fmName !== name) errors.push(`${name}: frontmatter name "${fmName}" must equal folder name`);
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(name)) errors.push(`${name}: folder name must be kebab-case`);
  if (!description || description.length < 60) errors.push(`${name}: description should say what it does and when to use it (60+ chars)`);
  if (description && !/use (when|before|after)/i.test(description)) errors.push(`${name}: description should include "Use when/before/after ..."`);
  if (!/^# .+/m.test(text)) errors.push(`${name}: missing "# Title"`);
  if (!/^## .+/m.test(text)) errors.push(`${name}: needs at least one "## " section of steps`);
  for (const [, ref] of text.matchAll(/`((?:references|templates|scripts)\/[\w./-]+)`/g)) {
    if (!existsSync(join(root, name, ref))) errors.push(`${name}: references missing file ${ref}`);
  }
}

for (const f of ['.claude-plugin/plugin.json', '.claude-plugin/marketplace.json', 'hooks/hooks.json']) {
  try { JSON.parse(readFileSync(join(repo, f), 'utf8')); } catch (e) { errors.push(`${f}: invalid JSON (${e.message})`); }
}

try {
  const hooks = JSON.parse(readFileSync(join(repo, 'hooks/hooks.json'), 'utf8')).hooks ?? {};
  for (const [event, groups] of Object.entries(hooks)) {
    for (const g of groups) for (const h of g.hooks ?? []) {
      const script = h.command?.match(/\$\{CLAUDE_PLUGIN_ROOT\}\/([^"\s]+)/)?.[1];
      if (!script || !existsSync(join(repo, script))) errors.push(`hooks.json ${event} "${g.matcher}": command must run an existing \${CLAUDE_PLUGIN_ROOT}/ script`);
    }
  }
} catch { /* reported above */ }

if (errors.length) {
  console.error(errors.map((e) => `✗ ${e}`).join('\n'));
  process.exit(1);
}
console.log(`✓ ${names.length} skills valid, manifests and hooks OK`);
