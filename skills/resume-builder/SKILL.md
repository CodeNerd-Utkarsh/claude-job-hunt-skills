---
name: resume-builder
description: Write, improve or tailor an ATS-friendly one-to-two-page LaTeX resume, build the PDF with Tectonic, and produce a public-safe copy with confidential client or sensitive names removed. Use when someone asks to create, rewrite, polish, tailor or rebuild their resume or CV, or before a job hunt starts.
---

# Resume builder

The output is `job-hunt/resume/resume.tex`, then `job-hunt/resume/versions/<Name>_Resume_<timestamp>.pdf` (only the latest kept), plus `job-hunt/resume/public/<Name>_Resume.pdf`, the copy that gets uploaded.

## Steps

1. **Gather source material.** Use the existing resume (any format), LinkedIn export, portfolio, and `job-hunt/candidate-profile.md` if present. Ask only for what's missing: roles, dates, the stack per role, and 2–5 concrete outcomes per role with numbers where the candidate knows them.
2. **Draft into `templates/resume-template.tex`** (copy it to `job-hunt/resume/resume.tex`). Structure:
   1. Header: name, title line, keyword line, contact box.
   2. Summary: 3–4 sentences. Years, core stack, the current headline project, and one quantified win.
   3. Technical Skills: grouped rows. Only skills the candidate has used for real.
   4. Experience: newest first. `\role{Company}{Title (type)}{Dates · Location}`, a one-line `\context{}` describing the product, then 4–9 bullets.
   5. Projects (optional), then Education.
3. **Bullet rules:**
   - Write each bullet as action verb, then what was built (with tech), then the result or scale.
   - Bold 1–3 key phrases per bullet. No first person.
   - Every claim must be true. **Never add skills, numbers or titles the candidate didn't give.** Reword and reorder freely, but don't pad.
   - Keep the candidate's stated total experience consistent with the summary.
   - Watch for early overlapping contracts or college freelance work: portals compute experience from the earliest date. Label them clearly (e.g. "Freelance, during college") if the candidate wants.
4. **ATS checks:**
   - one column, real text (no images or icons for text)
   - standard section names
   - dates in a consistent format
   - links as `\href`
   - no tables in Experience
5. **Build** with `scripts/build_resume.sh job-hunt/resume/resume.tex`. It compiles with Tectonic, saves a timestamped PDF in `versions/` and deletes older ones. Fix any LaTeX errors, then check the page count: aim for 1 page under 5 years of experience, at most 2 otherwise.
6. **Public-safe copy:**
   - Read the never-mention list from the profile (confidential clients, sensitive industry words).
   - Create `job-hunt/resume/public/resume.tex` with those removed or generalized (e.g. "Client: X" becomes nothing; "for pharma clients" becomes "for research organizations").
   - Build it to `public/<Name>_Resume.pdf`.
   - Verify with `pdftotext` or by grepping the .tex that none of the names remain.
   - **This is the file every other skill uploads.** The filename must stay generic: never put a company or role in it.
7. **Tailoring** (optional, per job): only when the job description clearly rewards it. Reorder skills and bullets and adjust the summary. Save the result outside `versions/` with the same generic filename, and never invent anything to match the job description.
8. **Report** the paths, page count, and any claims that need the candidate's confirmation.

## Don'ts

- No photos, date of birth, marital status or religion unless the candidate's market requires it and they ask.
- No "References available on request".
- Don't keep more than the latest PDF in `versions/`.
