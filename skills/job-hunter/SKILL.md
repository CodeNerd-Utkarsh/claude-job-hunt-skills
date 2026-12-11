---
name: job-hunter
description: Find fresh job postings that match the candidate's profile across job portals, company job pages (Lever, Ashby, Greenhouse, Workable, Keka) and investor-portfolio job boards, score each against job-hunt/candidate-profile.md, and write a ranked shortlist without applying. Use when someone asks to find, search or hunt for jobs, or wants today's matches.
---

# Job hunter

Read `job-hunt/candidate-profile.md` first. If it's missing, run `job-hunt-setup`. Read `job-hunt/applications.csv` so nothing already applied to or skipped comes back.

## Where to search

Fresh postings first: last 24 hours, then 3 days, then 7. See `references/sources.md` for each source's URL patterns, filters and quirks.

1. **Portals the user is logged in to.** Use their search pages in the user's browser with Claude in Chrome. Put the city in the keywords, because many portals ignore the location filter.
2. **Company job pages.** Web-search `site:jobs.lever.co`, `site:jobs.ashbyhq.com`, `site:job-boards.greenhouse.io`, `site:apply.workable.com` and `site:*.keka.com/careers` with role + country. Also browse the job pages of companies in the candidate's target space.
3. **Investor-portfolio job boards** (often the best fresh source for startups). Use the board's own filters, e.g. `?jobTypes=Full+Stack+Engineer&locations=India&postedSince=P7D`.
4. **LinkedIn hiring posts,** sorted by Latest, if the user allows LinkedIn activity. They often carry a recruiter email: log it to `leads.md`.

**Use only each site's own UI and public pages.** Never call private or internal APIs, read CSRF tokens, or scrape logged-in data at speed. Keep a human pace. If a site shows a bot check, stop and tell the user.

## Scoring each posting

All checks come from the profile:
- **Role and stack** match. Read the job description, not just the title: "Full Stack" titles are often Java, .NET or PHP inside.
- **Experience minimum** within the accepted range.
- **Listed pay max** at or above the floor, or pay not shown.
- **Location and work mode** acceptable.
- **Fresh,** and still open.
- **Not a duplicate.** Grep every CSV log for the company plus role, across all platforms.
- **Not a scam.** See the red flags in `references/sources.md`.

Give each posting a score from 0 to 5 (fit) and a one-line reason.

## Output

Write `job-hunt/shortlist-YYYY-MM-DD.md` with a table: score, company, role, location, experience range, pay if listed, link, apply method (Easy Apply / Quick Apply / company form / email), and the reason.

- **Skipped postings:** list them separately with the reason, so the candidate can override.
- **Email-only and referral leads:** these go to `leads.md`.
- **Next step:** finish by pointing to `/job-applier`.

## Honesty about yield

Tell the candidate plainly when a source has run out. After 2–3 days of daily runs, most portals mostly show reposts. Suggest widening a filter only as a question, never by changing the profile yourself.
