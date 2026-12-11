<div align="center">

# Job Hunt Skills for Claude Code

**Four [Claude Code](https://docs.claude.com/en/docs/claude-code/overview) skills that take a candidate from "I need a job" to applications sent and logged, with a person approving every sensitive step, and a sanitizer hook that blocks harmful tool calls before they run.**

[![Validate](https://github.com/CodeNerd-Utkarsh/claude-job-hunt-skills/actions/workflows/validate.yml/badge.svg)](https://github.com/CodeNerd-Utkarsh/claude-job-hunt-skills/actions/workflows/validate.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-6D5BD0.svg)](LICENSE)
![Skills](https://img.shields.io/badge/skills-4-2B2D42)
![Sanitizer](https://img.shields.io/badge/sanitizer-PreToolUse%20hook-2E7D32)
![Claude Code plugin](https://img.shields.io/badge/Claude%20Code-plugin-D97757)

[Skills](#the-skills) · [Install](#install) · [Sanitizer](#the-sanitizer) · [Principles](#principles) · [Contributing](CONTRIBUTING.md)

</div>

---

## The skills

| Skill | What it does |
| --- | --- |
| [job-hunt-setup](skills/job-hunt-setup/SKILL.md) | Interviews the candidate once and writes `job-hunt/candidate-profile.md`. That file holds the target role, filters, approved answers and the never-share list, and every other skill reads it. |
| [resume-builder](skills/resume-builder/SKILL.md) | Writes or improves an ATS-friendly LaTeX resume, builds the PDF, and makes a **public-safe** copy with confidential client names removed. |
| [job-hunter](skills/job-hunter/SKILL.md) | Searches job portals, company job pages and investor-portfolio job boards for **fresh** postings and scores each one against the profile. It doesn't apply. |
| [job-applier](skills/job-applier/SKILL.md) | Applies through the candidate's own logged-in browser using Claude in Chrome. It hands CAPTCHAs, passwords and one-time codes to the person, never guesses an answer, avoids duplicates and logs everything. |

```mermaid
flowchart LR
    A[job-hunt-setup] --> B[resume-builder] --> C[job-hunter] --> D[job-applier]
    D -- daily --> C
```

## Principles

These come from a real multi-day job hunt:

1. **One source of truth.** Every rule and answer lives in `candidate-profile.md`. Skills never invent an answer that isn't in that file or on the resume. Unknown answers go to a **Needs-user** list.
2. **Honest by default.** The resume can be reworded and reordered, never padded. Experience is stated the same way everywhere.
3. **The human does the human parts.** CAPTCHAs, passwords, one-time codes, payments, legal declarations, interview times and offers are always handled by the person.
4. **Quality over volume.** After the first day, most portals run dry. A daily run on postings from the last 24 hours, with notes written for each role, beats mass applying.
5. **Protect the candidate.** Keep a human pace, respect daily limits, never expose a current employer's confidential details, and flag scams.

## Install

### Option 1: as a Claude Code plugin (skills + sanitizer)

```text
/plugin marketplace add CodeNerd-Utkarsh/claude-job-hunt-skills
/plugin install job-hunt-skills@claude-job-hunt-skills
```

The **sanitizer is only active with this option**, because it ships as the plugin's hook.

### Option 2: from a local clone

```bash
git clone https://github.com/CodeNerd-Utkarsh/claude-job-hunt-skills.git
claude --plugin-dir ./claude-job-hunt-skills
```

### Option 3: copy individual skills

```bash
cp -r claude-job-hunt-skills/skills/* ~/.claude/skills/
```

Copied skills work, but **without the sanitizer**. To keep it, also register `hooks/sanitizer.mjs` as a `PreToolUse` hook in your own settings (see [`hooks/hooks.json`](hooks/hooks.json) for the matchers).

### Requirements

- **Claude Code.**
- **Node.js 20+**, which runs the sanitizer hook.
- **The Claude in Chrome extension,** for applying.
- **`tectonic`** for building the resume PDF (`brew install tectonic`).

> Read a skill before installing it, as you would any script you run with your accounts.

## The sanitizer

[`hooks/sanitizer.mjs`](hooks/sanitizer.mjs) is a `PreToolUse` hook. Claude Code runs it **before** every Bash command, file write and Claude in Chrome action. When a call matches a rule, it is **denied**, and Claude is told why and what to do instead. The sanitizer never auto-approves anything, so your normal permission prompts still apply on top.

**Always on** (in every project while the plugin is enabled):

| Rule | Blocks, for example |
| --- | --- |
| `destructive-delete` | `rm -rf ~`, `rm -rf ~/Documents`, `rm -r job-hunt`, `xargs rm -rf`, `find ~ -delete` |
| `privilege-escalation` | `sudo …`, `doas …` |
| `system-change` | `mkfs`, `dd of=/dev/…`, `shutdown`, `launchctl`, `crontab`, fork bombs |
| `remote-code` | `curl … \| sh`, `bash <(curl …)`, `base64 -d \| sh` |
| `secrets` | `~/.ssh`, `~/.aws`, `.env`, the macOS keychain, browser `Login Data` and cookies, `gh auth token`, `printenv` |
| `guard-tampering` | editing `.claude/settings*.json`, hooks, or the sanitizer itself; `--dangerously-skip-permissions` |
| `persistence` | writing `~/.zshrc` and other shell startup files, `LaunchAgents`, `/etc` |

**Inside a job-hunt workspace** (any directory containing `job-hunt/`, or everywhere with `JOB_HUNT_SANITIZER=strict`):

| Rule | Blocks, for example |
| --- | --- |
| `exfiltration` | `curl -d/-F/-T/-X POST`, `nc`, `scp host:`, `gh gist create`, inline Python/Node scripts making network calls |
| `messaging` | `mail`/`sendmail`, `osascript` beyond `display notification`, opening Mail, WhatsApp or `mailto:` |
| `personal-data-git` | `git add job-hunt/…`, `git add -f`, `git add -A` while `job-hunt/` isn't git-ignored |
| `git-force` | `git push --force` |
| `browser-js` | page scripts that call `fetch`/XHR, read cookies, storage or CSRF tokens, `form.submit()`, or `eval` |
| `browser-navigate` | `javascript:`, `file:` and `data:` URLs, `chrome://password-manager`, personal data in URL parameters |
| `sensitive-id` | typing or storing card numbers (Luhn-checked), Aadhaar, PAN, IFSC, SSN or IBAN |
| `upload-scope` | uploading anything except `job-hunt/resume/public/*.pdf` |
| `pay-in-logs` | CTC, LPA or salary figures in `applications.csv`, `leads.md`, `needs-user.md` or shortlists |

**Fail-closed.** If the hook hits an internal error or gets malformed input, it denies the call rather than letting it through.

**Its limits.** It's a safety net, not a sandbox: pattern rules catch accidents and the usual shapes of prompt-injected commands, not a determined attacker. Passwords and OTPs can't be recognised by pattern, so the skills' own rules (the user types them) still matter. If Node isn't installed, Claude Code lets the call proceed, so install Node. See [SECURITY.md](SECURITY.md).

**Tests.** Every rule is tested for what it blocks and for the normal skill commands it must allow: `npm test`.

## Workspace layout

The skills create this folder in the directory you run them from:

```text
job-hunt/
  candidate-profile.md      # the rules + answers (private, never commit)
  resume/                   # resume.tex, built PDFs, public-safe copy
  applications.csv          # one log for every portal
  needs-user.md             # questions only the candidate can answer
  leads.md                  # emails, referral contacts, apply-on-site links
  profile-updates.csv       # what was changed on which portal
```

## Usage

1. `/job-hunt-setup`: answer the interview, about 10 minutes.
2. `/resume-builder`: produce or polish the resume and the public-safe copy.
3. `/job-hunter`: get a ranked shortlist of fresh matches.
4. `/job-applier`: apply to the shortlist. Stay nearby for CAPTCHAs.
5. Repeat steps 3 and 4 daily.

## Privacy

`candidate-profile.md` contains personal data such as CTC, phone and notice dates. Keep `job-hunt/` out of git: the setup skill adds a `.gitignore`, and the sanitizer refuses to commit it.

## Repository layout

```text
.claude-plugin/
  plugin.json          plugin manifest (name: job-hunt-skills)
  marketplace.json     lets /plugin marketplace add install it
skills/<name>/         one folder per skill: SKILL.md + references/templates/scripts
hooks/
  hooks.json           registers the sanitizer as a PreToolUse hook
  sanitizer.mjs        hook entry point (stdin JSON in, deny decision out)
  rules.mjs            the rules, as a pure function
tests/                 sanitizer tests (node --test)
scripts/validate.mjs   checks skills, manifests and hooks
```

## Contributing

Ideas, portal playbooks, sanitizer rules and new skills are welcome. Please read [CONTRIBUTING.md](CONTRIBUTING.md) first; it is short.

## License

[MIT](LICENSE) © 2026 Utkarsh Singh

Built by [Utkarsh Singh](https://utkarsh-dev-one.vercel.app), Full-Stack Software Engineer · [LinkedIn](https://www.linkedin.com/in/utkarsh-dot-dev/)
