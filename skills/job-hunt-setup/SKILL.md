---
name: job-hunt-setup
description: Interview a job seeker once and write job-hunt/candidate-profile.md, the single source of truth (target roles, experience and pay filters, notice period, approved screening answers, never-share list) that the resume-builder, job-hunter and job-applier skills read. Use when someone starts a job search, says "set up my job hunt", or their profile file is missing or stale.
---

# Job hunt setup

Goal: produce `job-hunt/candidate-profile.md` from `templates/candidate-profile.md`, filled with the candidate's **own confirmed answers**. Every later skill obeys this file. Anything not in it counts as unknown and must not be guessed.

## Steps

1. **Check for an existing profile.** If `job-hunt/candidate-profile.md` exists, show what's there and ask what changed. Update it in place.
2. **Read the resume first,** if one is provided (PDF, .tex, .docx or LinkedIn export), and pre-fill what you can. Show the pre-filled values for confirmation. A resume date is not the same as a confirmed fact: total experience, in particular, must be **stated by the candidate**. Portals compute it from the earliest job, and that often includes internships or freelance work done during college.
3. **Interview in short batches,** using AskUserQuestion where the answers are choices. Cover:
   - **Target:**
     - role titles
     - stack and skills they are strongest in
     - roles to avoid (stacks, functions)
     - seniority
   - **Filters:**
     - accepted experience-minimum range (e.g. "minimum 3–4 years, any upper bound")
     - pay floor (skip if the listed max is below X; apply if no pay is shown)
     - locations, remote or onsite, willingness to relocate
     - contract OK? shift timings OK?
   - **Availability:** notice period, or last working day plus earliest join date. "Have you resigned?"
   - **Answers they confirm for forms:**
     - total years
     - years per core skill (only the ones they confirm)
     - current and expected CTC (typed into form fields only)
     - gender (optional)
     - degree, university and graduation year
     - work authorization
     - "share contact info with recruiters?"
   - **Identity and privacy:**
     - which email and phone to use on applications
     - the employer name to use on forms
     - names that must **never** appear: confidential clients, the current employer on public posts, the work email
   - **Comfort level:**
     - may agents create portal accounts (via Google or LinkedIn sign-in)?
     - post comments or send DMs on LinkedIn?
     - reply to recruiters on portal inboxes?
   - **Portals already logged in.** Account creation is off unless they say yes.
4. **Write the file.** Fill the template exactly. Leave unknowns as `UNCONFIRMED: ask the user`, never a guess.
5. **Create the workspace:**
   - folders: `job-hunt/resume/`
   - an empty `applications.csv` with the header `date,platform,company,role,location,link,status,notes`
   - `needs-user.md`, `leads.md`, and `profile-updates.csv` (`date,portal,fields_updated,notes`)
   - a `.gitignore` containing `job-hunt/` if the folder is inside a git repo
6. **Summarize** the filters back in 5–6 lines and point to `/resume-builder` or `/job-hunter`.

## Rules

- **Pay figures** never go in CSV notes. They live only in the profile file and in form fields.
- **Later changes:** when the candidate changes a rule ("only 12 LPA+", "never show my employer"), update the profile file immediately and date the change.
- **Keep it short:** the file should stay under about 150 lines so agents can read it whole.
