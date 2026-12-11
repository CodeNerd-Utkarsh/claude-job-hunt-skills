# Job sources: what works and the gotchas

Field notes from real runs. India-focused examples, but the patterns generalize.

## Portals
- **LinkedIn Jobs:**
  - Filter Easy Apply plus Past 24 hours. The location filter is often ignored, so put the city in the keywords.
  - Many "Senior" roles say 5+ years.
  - Hiring **posts** (Content search, Latest) surface roles not in Jobs and often include an email.
- **Naukri:**
  - Freshness "1 day", experience set to the candidate's years.
  - Many listings send you to the company's own site.
  - There's a daily apply quota.
  - Its chatbot questionnaires offer range buckets.
  - Recruiters favour profiles updated today, and re-saving the headline refreshes yours.
- **foundit:**
  - Jobs whose source is linkedin.com only open LinkedIn when you click Apply Now, yet foundit marks them "Applied". **Only Quick Apply counts.**
  - It rate-limits fast browsing.
  - Saving an employment entry can recompute total experience, so re-check it.
- **Indeed:**
  - Use "Easily apply". There are frequent CAPTCHAs and Cloudflare checks, which the user solves.
  - It uses the resume stored on the profile.
- **Instahyre:**
  - "Sourced" listings only open the employer's ATS, so they aren't a real Instahyre application.
  - It has no post dates; higher job IDs are newer.
- **Wellfound:**
  - It wants a short cover note.
  - A Cloudflare check appears after bulk browsing.
  - Some companies block applicants by location.
- **Cutshort:**
  - Prefer jobs marked "actively reviewing".
  - Screening questionnaires come after you apply.
  - Profile saves require a declaration checkbox, which the user ticks.
- **Hirist, Uplers, Talent500, Glassdoor, YC Work at a Startup:**
  - Good secondary sources.
  - Uplers and Talent500 recompute experience from the resume, so correct it on every form.
  - YC asks for salary in USD only.

## Company job pages
- Lever, Ashby, Greenhouse and Workable are usually quick, guest-friendly forms.
- **Keka** forms often require the current employer, and sometimes date of birth.
- **Darwinbox** needs an account.
- Web search surfaces many closed postings, so check the page is live.

## Investor-portfolio boards
- Peak XV (careers.peakxv.com) and Lightspeed (jobs.lsvp.com) take URL filters, e.g. `jobTypes`, `locations`, `postedSince=P7D`.
- Accel and General Catalyst have location filters on the page.
- Use the UI only.

## Scam and low-value red flags
Skip these and flag them to the candidate:
- Pay far above market for the level (e.g. 10× normal), especially from a profile whose headline isn't recruiting.
- Requests to "fill a form and send a soft copy", for ID, bank details or documents, or for any fee (training, visa, placement).
- Moving the chat to WhatsApp or Telegram early. Off-topic rapport or profiling questions ("which city are you from?", sports).
- Job text that names a different company than the poster, or asks you to email a free-mail address.
- Overseas "immigration" agencies posing as employers.
- Aggregator pages, Telegram job channels, and "pay for referral" posts.
- Contract-extension postings written for a named existing employee.
