# Contributing

Thanks for helping improve Job Hunt Skills. A typo fix, a sharper portal playbook, a new sanitizer rule or a whole new skill are all welcome.

## Ground rules

Every change must follow the [principles](README.md#principles):

1. One source of truth: answers come only from `candidate-profile.md` or the resume. Unknowns go to Needs-user.
2. Honest by default: reword and reorder, never pad or invent.
3. The human does the human parts: CAPTCHAs, passwords, OTPs, payments, legal declarations, offers.
4. Quality over volume, at a human pace.
5. Protect the candidate: no confidential names, no pay figures in logs or public text.

## Adding a skill

1. Create `skills/<kebab-case-name>/SKILL.md`. Copy an existing skill as a template.
2. Frontmatter: `name` equals the folder name; `description` says what it does **and when to use it** ("Use when ...").
3. Body: a `# Title` and at least one `## ` section of steps. Put long reference material in `references/`.
4. Add a row to the table in `README.md`.
5. Run `npm test` (validator + sanitizer tests).

## Changing the sanitizer

- Every new rule needs **both** a "blocked" and an "allowed" test case in `tests/sanitizer.test.mjs`, so it doesn't break normal skill use.
- Prefer narrow rules with a clear reason message. The reason is shown to Claude, so say what to do instead.
- Never add a rule that makes the hook *allow* something Claude Code would otherwise prompt for. The sanitizer only denies.

## Pull requests

- One skill or one concern per pull request; fill in the template; CI must be green.
- Call out any behaviour change (what a skill writes, asks or refuses, or what the sanitizer blocks) and add a line to `CHANGELOG.md`.

## Reporting issues

Use the issue templates. For anything security-related, see [SECURITY.md](SECURITY.md).

## Developing the sanitizer itself

The sanitizer blocks edits to `hooks/*.mjs` and `hooks/hooks.json` (so an agent can't switch it off). To work on it, disable the plugin in that session (`/plugin`) or edit the files yourself, then run `npm test`.
