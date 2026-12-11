# Portal playbooks: application flows and traps

## LinkedIn Easy Apply
- **Pre-filled answers** reuse your last ones, often wrong (e.g. "IT experience: 1"). Check every number on every page.
- **Resume:** pick the public-safe resume explicitly. Old uploads stay in the list; ask the user to delete them in Settings, then Job application settings.
- **Follow company** is ticked by default on the review page. Untick it and read the checkbox state back before Submit.
- **Work-experience pages** send every Experience entry on the profile. If the profile has a conflicting or confidential employer entry, don't submit.
- **Chat names:** when messaging, confirm the open chat header shows the intended person. Messages have gone to the wrong person when overlay chats were reused.

## Naukri
- Apply, then the chatbot. Answer from the profile. Range buckets are fine when they contain the confirmed number.
- Unconfirmed-skill questions mean Needs-user.
- "Apply on company site" means Skipped-external.

## foundit
- Click only Quick Apply. Apply Now on LinkedIn-sourced jobs just opens LinkedIn.

## Indeed and Glassdoor
- **Easily apply:** check the resume step, because it uses the stored resume.
- **CAPTCHAs and Cloudflare checks:** these are frequent. Notify the user and wait.
- **Job alert switch:** leave it off.

## Instahyre
- **Apply:** a toast confirms it. "Sourced" listings open the external ATS, so they're Skipped-external.

## Wellfound
- **Cover note:** required, 3–4 sentences.
- **Undo window:** about 5 minutes after applying.
- **"Add N things from your resume" prompts:** usually duplicates. Skip them.

## Cutshort
- **Applying** includes a message to the poster.
- **Questionnaires** arrive later. Notice buckets: pick the nearest at or above the real date.
- **If a questionnaire reveals pay below the floor,** leave it for the user.

## Company job pages
- **Lever, Ashby, Greenhouse, Workable:** guest forms. Resume upload often auto-fills experience wrongly, so fix it. Some have CAPTCHAs.
- **Keka:** often requires current employer, sometimes date of birth (Needs-user unless provided). "Languages" may be required.
- **SmartRecruiters:** guest form. Leave Experience and Education empty if they would add an unapproved employer.

## YC Work at a Startup
- **Sign-in:** Google. It imports LinkedIn history, so remove any confidential or duplicate entries.
- **Salary field:** USD only. Ask the user for a figure, or set it to flexible.
- **Notes:** each application needs a short note to the founder, specific to the company.

## Uplers and Talent500
- **Experience:** both recompute it from the resume (often too high). Correct it on every form.
- **Talent500 sign-in:** uses an email OTP, which the user types.
