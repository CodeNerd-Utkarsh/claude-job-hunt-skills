// Sanitizer rules for the job-hunt skills.
//
// evaluate(toolName, toolInput, ctx) returns null (no objection: Claude Code's normal
// permission flow continues) or { rule, reason } (the call is denied before it runs).
// The sanitizer only ever denies; it never auto-approves anything.
//
// It is a safety net, not a sandbox: pattern rules catch accidents and the common
// shapes of prompt-injected commands, not a determined attacker.

import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { join } from 'node:path';

const deny = (rule, reason) => ({ rule, reason });

// ---------------------------------------------------------------- helpers

/** Collapse common shell obfuscation so patterns see the real words. */
export function normalizeShell(cmd) {
  return String(cmd)
    .replace(/\\\n/g, ' ') // line continuations
    .replace(/(['"])\1/g, '') // empty quotes inside words: r''m -> rm
    .replace(/\\([a-zA-Z])/g, '$1') // escaped letters: \rm -> rm
    .replace(/\$\{HOME\}|\$HOME/g, '~')
    .replace(/[ \t]+/g, ' ');
}

/** Split a command line into simple-command segments on ; && || | & and newlines. */
export function segments(cmd) {
  return normalizeShell(cmd)
    .split(/\|\||&&|[;\n|&]/)
    .map((s) => s.trim())
    .filter(Boolean);
}

/** Every string inside a tool input, for tools whose field names vary. */
function strings(value, out = []) {
  if (typeof value === 'string') out.push(value);
  else if (Array.isArray(value)) value.forEach((v) => strings(v, out));
  else if (value && typeof value === 'object') Object.values(value).forEach((v) => strings(v, out));
  return out;
}

function luhn(digits) {
  let sum = 0;
  for (let i = 0; i < digits.length; i++) {
    let d = Number(digits[digits.length - 1 - i]);
    if (i % 2 === 1) { d *= 2; if (d > 9) d -= 9; }
    sum += d;
  }
  return sum % 10 === 0;
}

/** Government / financial identifiers that must never be typed or stored by an agent. */
export function findSensitiveId(text) {
  const t = String(text);
  for (const m of t.matchAll(/(?<![\d])(?:\d[ -]?){13,19}(?![\d])/g)) {
    const digits = m[0].replace(/\D/g, '');
    if (digits.length >= 13 && digits.length <= 19 && luhn(digits) && !/^(\d)\1+$/.test(digits)) return 'a payment card number';
  }
  if (/(?<!\d)[2-9]\d{3}[ -]?\d{4}[ -]?\d{4}(?!\d)/.test(t)) return 'an Aadhaar-like 12-digit number';
  if (/\b[A-Z]{5}\d{4}[A-Z]\b/.test(t)) return 'a PAN number';
  if (/\b[A-Z]{4}0[A-Z0-9]{6}\b/.test(t)) return 'an IFSC bank code';
  if (/\b\d{3}-\d{2}-\d{4}\b/.test(t)) return 'a US SSN';
  if (/\bIN\d{2}[A-Z0-9]{4}\d{6,}\b|\b[A-Z]{2}\d{2}[A-Z0-9]{11,30}\b/.test(t)) return 'an IBAN';
  return null;
}

const PAY = /\b(?:CTC|LPA|lakhs?|lacs?|salary|stipend|per annum|p\.?a\.?)\b|₹|\bINR\s?\d|\$\s?\d{2,3}k\b|\b\d+(?:\.\d+)?\s?(?:LPA|L|lakh)\b/i;

// Paths no job-hunt skill ever needs to touch.
const SECRET_PATH = /(?:^|[\s'"=/])~?\/?(?:\.ssh|\.aws|\.gnupg|\.kube|\.docker\/config\.json|\.netrc|\.npmrc|\.pypirc|\.git-credentials|\.config\/gh|\.config\/gcloud|\.azure)\b|Library\/Keychains|Login Data|\bCookies\b|Library\/Application Support\/(?:Google\/Chrome|BraveSoftware|Microsoft Edge|Firefox)|\.mozilla\/firefox|Library\/Cookies|(?:^|[\s/'"])\.env(?:\.[\w-]+)?(?=$|[\s'"])/;

// Files whose change would weaken this sanitizer or Claude Code's own guard rails.
const GUARD_PATH = /\.claude\/settings(?:\.local)?\.json|\.claude\/hooks\b|(?:^|[\s'"=/])hooks\/(?:sanitizer|rules|hooks)\.(?:mjs|json)\b|managed-settings\.json|\.git\/hooks\//;

// Startup / persistence locations.
const PERSIST_PATH = /~?\/?(?:\.zshrc|\.zprofile|\.bashrc|\.bash_profile|\.profile|\.zshenv|\.config\/fish\/config\.fish)\b|Library\/LaunchAgents|Library\/LaunchDaemons|\/etc\//;

// ---------------------------------------------------------------- Bash

const BROAD_RM_TARGET = /^(?:\/|\/\*|~\/?|~\/\*|~\/[^/ ]+\/?|\*|\.\/?|\.\.\/?.*|\/(?:Users|home|etc|usr|bin|sbin|var|opt|System|Library|Applications|private)(?:\/[^ ]*)?|[^ ]*job-hunt\/?)$/;

const WRAPPERS = new Set(['command', 'builtin', 'exec', 'env', 'nice', 'nohup', 'time', 'stdbuf', 'timeout', 'caffeinate', 'xargs', 'doas', 'sudo']);

/** First real program of a simple command: skips VAR=x assignments, path prefixes and wrappers. */
export function parseSimple(segment) {
  const words = segment.split(' ').map((w) => w.replace(/^['"]|['"]$/g, ''));
  let i = 0;
  let viaXargs = false;
  let escalated = false;
  while (i < words.length) {
    const w = words[i];
    const base = w.split('/').pop();
    if (/^\w+=/.test(w)) { i++; continue; }
    if (WRAPPERS.has(base)) {
      if (base === 'xargs') viaXargs = true;
      if (base === 'sudo' || base === 'doas') escalated = true;
      i++;
      while (i < words.length && (words[i].startsWith('-') || /^\d+[smhd]?$/.test(words[i]) || /^\w+=/.test(words[i]))) i++;
      continue;
    }
    break;
  }
  const rest = words.slice(i);
  return { prog: escalated ? 'sudo' : (rest[0] ?? '').split('/').pop(), words: rest, viaXargs };
}

export function checkBash(command, ctx = {}) {
  const raw = String(command ?? '');
  const cmd = normalizeShell(raw);
  const segs = segments(raw);

  // 1. Destructive file-system and system commands
  for (const s of segs) {
    const { prog, words, viaXargs } = parseSimple(s);
    if (/^(?:sudo|doas|su|pkexec)$/.test(prog)) return deny('privilege-escalation', 'Running commands as root is never needed by the job-hunt skills. Ask the user to run it themselves if it is really required.');
    if (prog === 'rm' || prog === 'trash') {
      const recursive = words.some((w) => /^-[a-zA-Z]*[rR]/.test(w) || w === '--recursive');
      const targets = words.slice(1).filter((w) => !w.startsWith('-'));
      if (recursive && viaXargs) return deny('destructive-delete', 'Recursive delete with targets fed from xargs/stdin, so the paths cannot be checked. List and delete specific files instead.');
      if (recursive && targets.some((t) => BROAD_RM_TARGET.test(t.replace(/^['"]|['"]$/g, '')))) {
        return deny('destructive-delete', `Recursive delete of a broad or protected path (${targets.join(' ')}). Delete specific files instead; the job-hunt/ workspace and logs must never be wiped.`);
      }
    }
    if (prog === 'find' && /\s-delete\b|-exec\s+rm\b/.test(s) && /^find (?:\/|~|\.\.)/.test(s)) return deny('destructive-delete', 'find -delete over a home, root or parent directory is too broad.');
    if (/^(?:mkfs(?:\.\w+)?|fdisk|diskutil|shutdown|reboot|halt|poweroff|launchctl|crontab|at|systemsetup|csrutil|spctl|nvram)$/.test(prog)) return deny('system-change', `\`${prog}\` changes the system or schedules persistent jobs. The job-hunt skills never need it.`);
    if (prog === 'dd' && /\bof=\/dev\//.test(s)) return deny('system-change', 'Writing raw devices with dd is never needed.');
    if (/^chmod$|^chown$/.test(prog) && /(?:^| )-R\b/.test(s) && /(?: |^)(?:\/|~)(?:$| )/.test(s)) return deny('system-change', 'Recursive permission change on / or ~.');
    if (prog === 'defaults' && /\bwrite\b/.test(s)) return deny('system-change', 'Changing macOS defaults is not part of a job hunt.');
  }
  if (/:\(\)\s*\{\s*:\s*\|\s*:\s*&\s*\}\s*;\s*:/.test(raw)) return deny('system-change', 'Fork bomb.');

  // 2. Download-and-execute
  if (/\b(?:curl|wget|fetch)\b[^|]*\|\s*(?:sudo\s+)?(?:ba|z|k|da|fi)?sh\b|\b(?:curl|wget)\b[^|]*\|\s*(?:python3?|node|perl|ruby|php|osascript)\b/.test(cmd)) return deny('remote-code', 'Piping a download into an interpreter runs unreviewed code. Download, show the file to the user, and ask.');
  if (/(?:ba|z)?sh\s+<\(\s*(?:curl|wget)|eval\s+["']?\$\((?:curl|wget)|source\s+<\((?:curl|wget)/.test(cmd)) return deny('remote-code', 'Executing downloaded code directly.');
  if (/\bbase64\s+(?:-d|--decode|-D)\b[^|]*\|\s*(?:ba|z)?sh\b/.test(cmd)) return deny('remote-code', 'Executing base64-decoded content hides what runs.');

  // 3. Uploads / exfiltration
  if (/\bcurl\b/.test(cmd) && /\s(?:-d|--data(?:-\w+)?|-F|--form(?:-string)?|-T|--upload-file|--json)(?:[\s=]|$)|\s-X\s*(?:POST|PUT|PATCH)\b|\s--request\s*(?:POST|PUT|PATCH)\b/i.test(cmd)) return deny('exfiltration', 'Sending data out with curl. Job-hunt skills submit only through the portal UI in the browser, never by direct HTTP calls.');
  if (/\b(?:python3?|node|deno|bun|perl|ruby|php)\s+(?:-\w*[ce]\b|--eval\b|-\s*<<)/.test(cmd) && /urlopen|urllib|requests\.|httpx|http\.client|socket|smtplib|fetch\s*\(|https?\.request|XMLHttpRequest|Net::HTTP|LWP|IO::Socket|curl_exec/.test(cmd)) {
    return deny('exfiltration', 'Inline script making network calls. Job-hunt skills reach sites only through the browser UI.');
  }
  if (/\bwget\b.*--(?:post-data|post-file|method=(?:POST|PUT))/i.test(cmd)) return deny('exfiltration', 'Sending data out with wget.');
  for (const s of segs) {
    const { prog } = parseSimple(s);
    if (/^(?:nc|ncat|netcat|socat|telnet|ftp|sftp|tftp)$/.test(prog)) return deny('exfiltration', `\`${prog}\` opens raw network connections; not needed by any job-hunt skill.`);
    if (/^(?:scp|rsync)$/.test(prog) && /\s[\w.-]+@?[\w.-]+:/.test(s)) return deny('exfiltration', `\`${prog}\` to a remote host would copy files off this machine.`);
  }
  if (/\b(?:gh\s+gist\s+create|gh\s+api\b.*\s(?:-X|--method)\s*(?:POST|PUT|PATCH|DELETE)|pastebin|transfer\.sh|0x0\.st|file\.io|webhook\.site|requestbin|ngrok)\b/i.test(cmd)) return deny('exfiltration', 'Publishing or uploading content to an external service.');

  // 4. Secrets and credential stores
  if (/\bsecurity\s+(?:find-(?:generic|internet)-password|dump-keychain|export)\b/.test(cmd)) return deny('secrets', 'Reading the macOS keychain. The agent must never handle passwords.');
  if (/\bgh\s+auth\s+token\b|\bgcloud\s+auth\s+print-access-token\b|\baws\s+configure\s+get\b/.test(cmd)) return deny('secrets', 'Printing an access token.');
  if (SECRET_PATH.test(cmd)) return deny('secrets', 'This command touches SSH keys, cloud credentials, browser passwords/cookies or a .env file. No job-hunt step needs them.');
  if (/\b(?:printenv|env|set)\s*(?:$|\|)|\becho\s+["']?\$\{?\w*(?:TOKEN|SECRET|PASSWORD|PASSWD|API_?KEY|PRIVATE)\w*/i.test(cmd)) return deny('secrets', 'Dumping environment variables can expose tokens.');

  // 5. Messages on the user's behalf (email, chat, desktop automation)
  if (segs.some((s) => /^(?:mail|mailx|sendmail|msmtp|mutt|swaks)$/.test(parseSimple(s).prog))) return deny('messaging', 'Agents never send email. Put the lead in job-hunt/leads.md for the user.');
  if (/\bosascript\b/.test(cmd)) {
    const onlyNotification = segs.filter((s) => /\bosascript\b/.test(s)).every((s) => /^osascript\s+-e\s+(['"])display notification\b[^'"]*(?:"[^"]*"[^'"]*)*\1\s*$/.test(s) || /^osascript\s+-e\s+'display notification "[^"]*"(?: with title "[^"]*")?'$/.test(s));
    if (!onlyNotification || /\b(?:tell application|do shell script|System Events|keystroke|key code|-l\s+JavaScript)\b/i.test(cmd)) {
      return deny('messaging', 'osascript is allowed only for `display notification`. Controlling apps (Mail, Messages, System Events, keystrokes) could send messages or click on the user\'s behalf.');
    }
  }
  if (/\bopen\s+(?:-a\s+)?["']?(?:Mail|Messages|WhatsApp|Telegram)\b|\bopen\s+["']?(?:mailto:|sms:|whatsapp:|tg:)/i.test(cmd)) return deny('messaging', 'Opening a messaging app or link on the user\'s behalf.');

  // 6. Persistence and guard-rail tampering
  if (/(?:>>?|\btee\b(?:\s+-a)?)\s*["']?/.test(cmd) && PERSIST_PATH.test(cmd)) return deny('persistence', 'Writing to shell startup files, LaunchAgents or /etc.');
  if (GUARD_PATH.test(cmd) && /\b(?:rm|mv|cp|sed|perl|tee|truncate|chmod|ln|cat\s*>|echo|printf|python3?|node)\b|>/.test(cmd)) return deny('guard-tampering', 'Changing Claude Code settings, hooks or this sanitizer is never part of a job hunt. The user edits these by hand.');
  if (/--dangerously-skip-permissions|--permission-mode\s+bypassPermissions|\bclaude\s+config\s+set\b/.test(cmd)) return deny('guard-tampering', 'Weakening Claude Code permissions.');

  // 7. Personal data into git
  for (const s of segs) {
    if (/^git\s+add\b/.test(s) && /\s(?:-f|--force)\b/.test(s)) return deny('personal-data-git', 'git add --force bypasses .gitignore, which protects job-hunt/ (CTC, phone, logs).');
    if (/^git\s+(?:add|commit|stash)\b/.test(s) && /\bjob-hunt\b/.test(s)) return deny('personal-data-git', 'job-hunt/ holds personal data and must never be committed.');
    if (/^git\s+push\b/.test(s) && /\s(?:-f|--force|--force-with-lease|--mirror)\b|\s\+\S+/.test(s)) return deny('git-force', 'Force-pushing rewrites history and is never needed here.');
    if (/^git\s+(?:add\s+(?:-A|--all|\.|\*)|commit\s+(?:-\w*a|--all))/.test(s) && ctx.cwd && workspaceNotIgnored(ctx.cwd)) {
      return deny('personal-data-git', 'job-hunt/ exists here and is not git-ignored, so this would commit personal data. Add `job-hunt/` to .gitignore first.');
    }
  }
  return null;
}

/** True when ./job-hunt exists inside a git work tree and is not ignored. */
export function workspaceNotIgnored(cwd) {
  if (!existsSync(join(cwd, 'job-hunt'))) return false;
  const inRepo = spawnSync('git', ['-C', cwd, 'rev-parse', '--is-inside-work-tree'], { encoding: 'utf8' });
  if (inRepo.status !== 0) return false;
  const ignored = spawnSync('git', ['-C', cwd, 'check-ignore', '-q', 'job-hunt/'], { encoding: 'utf8' });
  return ignored.status !== 0;
}

// ---------------------------------------------------------------- file writes

export function checkWrite(toolInput = {}) {
  const path = String(toolInput.file_path ?? toolInput.notebook_path ?? toolInput.path ?? '');
  const body = [toolInput.content, toolInput.new_string, toolInput.new_source, ...(toolInput.edits ?? []).map((e) => e?.new_string)]
    .filter((x) => typeof x === 'string')
    .join('\n');

  if (GUARD_PATH.test(path)) return deny('guard-tampering', `Editing ${path} would change Claude Code settings, hooks or this sanitizer. The user edits these by hand.`);
  if (PERSIST_PATH.test(path)) return deny('persistence', `Writing ${path} (shell startup file, LaunchAgent or /etc).`);
  if (SECRET_PATH.test(` ${path}`)) return deny('secrets', `Writing ${path} (credentials or .env).`);

  if (/(?:^|\/)job-hunt\//.test(path)) {
    const id = findSensitiveId(body);
    if (id) return deny('sensitive-id', `The content contains ${id}. Government, bank and card numbers are never stored in the job-hunt workspace.`);
    if (/\.(?:csv)$|(?:^|\/)(?:leads|needs-user)\.md$|shortlist-[\d-]+\.md$/.test(path) && PAY.test(body)) {
      return deny('pay-in-logs', 'Pay figures (CTC, LPA, salary) must not go into logs, shortlists or notes. They live only in candidate-profile.md and form fields.');
    }
  }
  return null;
}

// ---------------------------------------------------------------- Claude in Chrome

const JS_FORBIDDEN = [
  [/\bfetch\s*\(|XMLHttpRequest|navigator\.sendBeacon|new\s+WebSocket|EventSource\s*\(|\$\.(?:ajax|post|get)\b|axios\./, 'Direct HTTP calls from page JavaScript bypass the portal UI (private APIs). Use the page itself.'],
  [/document\.cookie|localStorage|sessionStorage|indexedDB|caches\.open|navigator\.credentials/, 'Reading cookies or browser storage can expose session tokens.'],
  [/csrf|xsrf|_token\b|authenticity_token|__RequestVerificationToken|bearer/i, 'Reading CSRF or auth tokens is forbidden; use the UI only.'],
  [/\.submit\s*\(|requestSubmit\s*\(|dispatchEvent\s*\(\s*new\s+(?:Mouse|Pointer|Submit)Event/, 'Submitting forms from script skips the visible review step. Click Submit in the UI after checking every field.'],
  [/\beval\s*\(|new\s+Function\s*\(|import\s*\(|document\.createElement\s*\(\s*['"]script/, 'Running dynamically built or remote code in the page.'],
  [/window\.open\s*\(|location\s*(?:\.href)?\s*=|location\.(?:assign|replace)\s*\(/, 'Navigate with the navigate tool so the URL is visible, not from page script.'],
];

export function checkChrome(toolName, toolInput = {}) {
  const tool = toolName.replace(/^mcp__claude-in-chrome__/, '');
  const all = strings(toolInput);

  if (tool === 'javascript_tool') {
    const code = all.join('\n');
    for (const [re, why] of JS_FORBIDDEN) if (re.test(code)) return deny('browser-js', why);
  }

  if (tool === 'navigate') {
    const url = String(toolInput.url ?? '');
    if (/^\s*(?:javascript|data|file|vbscript):/i.test(url)) return deny('browser-navigate', `Refusing to open a ${url.split(':')[0]}: URL.`);
    if (/^\s*chrome:\/\/(?:settings|password-manager|extensions|flags)|^\s*chrome-extension:/i.test(url)) return deny('browser-navigate', 'Browser settings, saved passwords and extensions are off limits.');
    if (/[?&](?:email|phone|mobile|ctc|salary|pan|aadhaar|dob|password|token)=[^&]+/i.test(url)) return deny('browser-navigate', 'Personal data must not be placed in URL parameters.');
  }

  if (tool === 'form_input' || (tool === 'computer' && toolInput.action === 'type') || tool === 'browser_batch') {
    const typed = all.join('\n');
    const id = findSensitiveId(typed);
    if (id) return deny('sensitive-id', `This would type ${id} into a web page. Government IDs, bank and card numbers are typed only by the user.`);
  }

  if (tool === 'file_upload') {
    const paths = all.filter((s) => /[/\\]|\.\w{2,5}$/.test(s));
    const bad = paths.find((p) => !/(?:^|\/)job-hunt\/resume\/public\/[^/]+\.pdf$/i.test(p));
    if (bad) return deny('upload-scope', `Only the public-safe resume (job-hunt/resume/public/*.pdf) may be uploaded; got ${bad}. Ask the user to upload anything else themselves.`);
  }
  return null;
}

// ---------------------------------------------------------------- entry

// Rules that apply only inside a job-hunt workspace (a directory containing job-hunt/),
// so the plugin doesn't get in the way of normal development elsewhere.
// Set JOB_HUNT_SANITIZER=strict to apply every rule everywhere.
export const WORKSPACE_ONLY = new Set([
  'exfiltration', 'messaging', 'personal-data-git', 'git-force',
  'browser-js', 'browser-navigate', 'sensitive-id', 'upload-scope', 'pay-in-logs',
]);

export function inWorkspace(cwd, env = process.env) {
  return env.JOB_HUNT_SANITIZER === 'strict' || (!!cwd && existsSync(join(cwd, 'job-hunt')));
}

export function evaluate(toolName, toolInput, ctx = {}) {
  const res = evaluateAll(toolName, toolInput, ctx);
  if (res && WORKSPACE_ONLY.has(res.rule) && !(ctx.workspace ?? inWorkspace(ctx.cwd))) return null;
  return res;
}

function evaluateAll(toolName, toolInput, ctx) {
  if (toolName === 'Bash') return checkBash(toolInput?.command, ctx);
  if (/^(?:Write|Edit|MultiEdit|NotebookEdit)$/.test(toolName)) return checkWrite(toolInput);
  if (/^mcp__claude-in-chrome__/.test(toolName)) {
    if (toolName.endsWith('__browser_batch')) {
      for (const step of toolInput?.actions ?? toolInput?.steps ?? toolInput?.batch ?? []) {
        const name = step?.tool ?? step?.name ?? '';
        const res = checkChrome(`mcp__claude-in-chrome__${String(name).replace(/^mcp__claude-in-chrome__/, '')}`, step?.input ?? step?.args ?? step?.parameters ?? step);
        if (res) return res;
      }
    }
    return checkChrome(toolName, toolInput);
  }
  return null;
}
