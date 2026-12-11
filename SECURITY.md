# Security

These skills drive **your** browser, job-portal accounts and files. Treat them like scripts:

- Read a skill before installing it, and review changes before updating.
- Keep `job-hunt/` (your profile, CTC, phone and logs) out of every repository. The plugin `.gitignore` and the sanitizer both enforce this.
- Never paste passwords, OTPs, government IDs or bank details into chat for the agent to type. The skills refuse, and the sanitizer blocks it.

## The sanitizer

The plugin ships a `PreToolUse` hook (`hooks/sanitizer.mjs`) that checks every Bash command, file write and Claude in Chrome action **before it runs**, and denies the ones that are destructive, leak data or bypass a human step. See [the README](README.md#the-sanitizer) for the rule list.

It is a **safety net, not a sandbox**. Pattern rules can be evaded by a determined attacker. Keep Claude Code's permission prompts on, and don't run these skills with `--dangerously-skip-permissions`.

## Reporting

If you find a way a skill or the sanitizer can cause an unintended write, leak personal data, or skip a confirmation step, please report it privately via [GitHub security advisories](https://github.com/CodeNerd-Utkarsh/claude-job-hunt-skills/security/advisories/new) rather than a public issue.
