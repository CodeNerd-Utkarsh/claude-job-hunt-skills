---
name: job-applier
description: Apply to matching jobs through the candidate's own logged-in browser with Claude in Chrome, following job-hunt/candidate-profile.md exactly - correct pre-filled answers, upload the public-safe resume, hand CAPTCHAs/passwords/OTPs to the person, never guess unconfirmed answers, avoid duplicates, and log every application. Also handles approved recruiter replies, LinkedIn comments/DMs and keeping portal profiles current. Use when someone asks to apply to jobs, run a job-application round, or update their job profiles.
---

# Job applier

**Before anything:**
1. Load the `claude-in-chrome` skill.
2. Read `job-hunt/candidate-profile.md` in full.
3. Read `references/safety.md` and `references/playbooks.md`.
4. Read `job-hunt/applications.csv`.

The input is today's shortlist from `job-hunter`, or a URL the user gives.

## Browser rules

- **Load the tools** with one ToolSearch call: tabs_context_mcp, tabs_create_mcp, navigate, computer, read_page, find, get_page_text, javascript_tool, form_input, file_upload, tabs_close_mcp.
- **Tabs:** create one tab of your own and reuse it. Never touch the user's other tabs. Close your tab at the end.
- **If your tab group disappears** (the user closed the last tab), recreate a tab and continue.
- **Prefer `get_page_text` and `find` over screenshots.** Screenshot before clicking anything you haven't located precisely.
- **Pace:** human speed, with no rapid-fire submissions. Respect each portal's daily limits and stop when one is hit.

## Per-application loop

1. **Re-check fit** on the live job description (stack, experience minimum, pay, location, still open). Then grep every CSV for company plus role; skip duplicates and respect the per-company cap from the profile.
2. **Start the application.** Apply only through the portal's own flow (Easy Apply, Quick Apply, the company form). External redirects become `Skipped-external` with the link.
3. **Read every page before Next.** Portals pre-fill stale or computed values:
   - Set total experience to the profile's number.
   - Set each skill's years only if the profile confirms it.
   - Set notice, CTC (form fields only), location, relocation and work authorization from the profile.
   - Choose the public-safe resume.
   - Use only the approved email and phone.
   - Untick "Follow company", marketing, WhatsApp and SMS opt-ins.
4. **Unknown required questions** (years of an unconfirmed skill, date of birth, essays you can't answer truthfully from the resume, legal or criminal or health declarations, foreign-currency salary): don't guess. Close without submitting and add the exact question to `needs-user.md`.
5. **Employer fields:** use the approved employer name only. If the form would send a second, conflicting employer from the profile (for example LinkedIn work-experience pages), don't submit. Log Needs-user.
6. **CAPTCHA, bot check, password or OTP:** fill everything else, then notify the user and wait. Poll every ~20 s for up to 5 minutes, otherwise Needs-user.
   ```
   osascript -e 'display notification "<Portal>: please solve the check / enter the code in the browser tab, then leave it open." with title "Job hunt"'
   ```
   On non-macOS systems, tell the user in chat instead.
7. **Submit and confirm.** Only count it as Applied after a confirmation page or toast. Log it to `applications.csv` with today's date. No pay figures go in the notes.

## Cover notes and messages

- 3–4 sentences, specific to the role.
- Total years and the core stack; one relevant project described generically; availability; the portfolio link.
- No confidential names. No phone or email in public text.

## Optional activities

Run these only if the profile allows them:
- **Recruiter inbox replies:**
  - Short and professional, using profile facts only.
  - Interview requests: say the candidate will confirm a slot, and list the request for them.
  - Never accept an offer, agree to a time, or move off-platform.
- **LinkedIn comments:**
  - Only on genuine hiring posts that are fresh (at most 3 days old) and pass every filter.
  - Vary the wording and wait at least 60 s between comments.
  - Email-only posts go to `leads.md`.
- **DMs:** only to 1st-degree connections with a matching opening. Verify the chat header name before typing. Never send a connection invite beyond the weekly cap.
- **Profile upkeep:** keep notice, experience, CTC, locations, skills, headline and resume current on every portal. Each profile shows one employer name only.
  - Log each change to `profile-updates.csv`.
  - Don't tick legal declaration checkboxes; the user does.
  - On LinkedIn, turn off "share profile updates with network" before saving.

## Report

End with:
- applications sent, by platform, company and role
- replies sent, word for word
- Needs-user questions
- leads
- anything suspicious

Be honest about low yield, and say why.
