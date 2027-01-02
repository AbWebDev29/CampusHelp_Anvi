# Write-Up & Decisions

## Current State
Routes exist for signup, login, logout, profile entry (`/data`), saved profile (`/extension`) and college comparison (`/compare-colleges`). Not run or tested during setup.

## Architecture Decisions
- All pages share `public/css/campushelp.css`; the header is repeated per view because hbs partials are not registered. Layout uses container queries on `.page`, so the workspace still fits beside the split view.
- `.env` holds `PORT`, `MONGODB_USERNAME`, `MONGODB_PASSWORD`, `MONGODB_URI`; the code reads only `PORT` and `MONGODB_URI`.
- Split view (`public/js/split-view.js`) embeds only sites seen to work in an iframe; all others open in a window over the right half, because most official sites block embedding. The outside window gets no `opener`, so CampusHelp cannot close it.
- After login, users return to the page that asked for it (`req.session.returnTo`).
- Session secret is `SECRET_KEY` if set, otherwise random per start. Sessions are in memory, so they reset on restart either way.

- College data updates (`services/updater.js`): weekly Oct–Jun, quarterly Jul–Sep (India time); checked 10 s after start and hourly, state in the `collegedatas` collection. Manual: `npm run update:colleges -- --force`. NIRF ranking page gives rank and score only; the per-college PDFs answer 403 to automated requests, so students/placements/salary stay hand-kept in `colleges.js`. Admission dates (`data/admissions.json` as the seed) are looked up with Claude web search on each college's own domain.
- Anvi (`services/anvi.js`, `POST /api/anvi`, `js/anvi.js`): login required, 20 questions per student per hour, 300 per day site-wide (`ANVI_DAILY_LIMIT`); model `claude-opus-5-6` unless `ANVI_MODEL` is set. Profile data is never sent; emails, phone and Aadhaar-like numbers are removed from questions.
- 2027-01-01 (Anvi wants free): the chatbot now uses Gemini (`services/gemini.js`, `GEMINI_API_KEY`, model `gemini-3.5-flash-lite` unless `GEMINI_MODEL`), not Claude, with no web search; Google may use free-tier questions. Admission dates are updated by hand in `data/admissions.json`; the Claude lookup stays dormant unless `ANTHROPIC_API_KEY` is set.
- Profile: one field list (`profile/fields.js`) drives the form, workspace, apply mode (`/apply/:college`) and extension. Saving updates the newest entry; older duplicates are no longer shown.
- Sensitive data: Aadhaar and documents (`studentdocuments`, 1 MB each) are AES-256-GCM encrypted with `DATA_KEY`; without it they are not saved. Never change the key. Old plain numbers: `npm run encrypt:aadhaar`.
- Accounts: sessions in MongoDB (`SESSION_STORE=memory` to turn off), 5 failed logins per 15 min, password reset by Brevo HTTPS API (`BREVO_API_KEY`, `MAIL_FROM`; Render free blocks SMTP; Anvi said on 2026-12-31 the email setup is not required, so the link is hidden while unset), `/account` deletes everything.
- Extension (`my-autofill-extension/`): reads `GET /api/profile` with the site login and fills the open tab; load unpacked, not on the Chrome store.
- Profile form (2026-12-31, Anvi): every field and document is compulsory; sections save separately in the background (`POST /data/:section`), so validation lives in `services/profile.js`, not the model. Uploads never reload the page.
- Extension matching (2.2): a field's own label first, then the text in the previous cell or element, then its name. Text date boxes get the format named in the label or placeholder, else DD/MM/YYYY. Values longer than `maxlength` are skipped, and so are cells with several boxes (split names). Forms inside frames are not filled.
- Contact form (`controllers/contactController.js`): saved in the `messages` collection, 5 per hour per address, no email sent; read them in Atlas.
- Extension download: `GET /autofill/campushelp-autofill.zip` zips `my-autofill-extension/` on request. Profile subjects are form fields `subject1..7` (4 required) stored in the `subjects` array.
- Tests: `npm test`.
- Roadmap features (2027-01-02). Facts live in `data/` with a source and check date; a date not announced is listed as such, never guessed.
  - Days are `YYYY-MM-DD` strings in India time (`services/dates.js`). Tracker logic: `services/tracker.js`. An application without an ID is "planning" and does not count as applied.
  - Calendar: `services/calendar.js` builds one event list for the page, the `.ics` file, the private link (`/calendar/<token>.ics`, no application IDs in it) and reminders.
  - Reminders: web push, 7/3/1/0 days before, 8:00 to 20:59 IST, checked 20 s after start and hourly. Render's free tier sleeps, so they go out when the site next wakes; a scheduled `npm run send:reminders` would fix that. Push keys are created once and kept in the `settings` collection: losing them ends every subscription.
  - Parent consent: under-18s get a 7-day link for a parent. Self-declared, so possibly not "verifiable" in law. Saving without it is blocked from 2027-05-13 (`PARENT_CONSENT_FROM` overrides); a withdrawal blocks saving at once. Accounts without a date of birth are asked for it, and blocked from the same day.
  - Cutoffs: public CSV of JoSAA ranks, 2023 to 2025. JoSAA allows reuse only with permission, so `data/cutoffs.json` is gitignored. Bands: likely = 10% inside every year's closing rank; unlikely = 10% outside all. Tested on 2025 from the three years before: open for 98% of likely, 57% of borderline, 6% of unlikely.
  - Scholarship and cost answers stay in the browser. CSAB amounts come from a news report.
- `/img` and `/css` are served before the session: with rolling cookies, a slow image could put back the old session cookie right after a login.

- Roadmap CAN features (2027-01-02).
  - `/exams`: form fees (`data/examFees.js`, each with year and source) and clashes (exam sittings of different exams that overlap or are back to back).
  - `/share/:token`: read-only parent page; `plans.shareToken`, made or switched off from `/deadlines`. No application IDs, notes, own dates, profile or documents.
  - `/counselling/up`: UPTAC 2026 as a guide (`data/stateCounselling.js`).
  - Hindi: `lang` cookie, set by `/language/:code` or `?lang=`; `res.locals.hi`. Translated: nav, guides hub, first 30 days (separate `-hi.hbs` views, edit both), share page. Not checked by a Hindi speaker.
  - `/mentor`: interest only (`plans.mentorTopic`); no matching or messaging.
  - Tests: `test/can.test.js`.

## Data & Pipeline Contract
- **Input schema:** `POST /signup` takes `name, email, password, dateOfBirth`; `POST /login` takes `email, password`.
- **Profile (`POST /data/:section`):** also needs `consent=yes`; more optional fields are listed in `profile/fields.js`, and Aadhaar is now optional. Original list: `name, age, mobileNumber, emailId, adharNumber, address, fathersName, mothersName, fatherMobileNumber, fatherEmail, motherMobileNumber, motherEmail, boardOfEducation, seniorSecondaryPercentage, secondaryPercentage, subjects`. All required in `models/data.js`; `subjects` may be comma-separated; `user` comes from the session.
- **Responses:** server-rendered pages and redirects. Signup goes to `/data`, login and profile save go to `/extension`.
- **Session:** `req.session.user = { id, email, name }`, 1 hour cookie, default in-memory store.
- **College data:** `public/js/colleges.js`: complete NIRF 2025 Engineering top 50 plus 6 extra colleges; figures copied from each college's NIRF PDF (UG 4-year, 2023-24). NIRF 2026 Engineering was not published as of 2026-12-29. Compare 2 to 4 colleges; `/compare-colleges` needs no login.
- **Applications (`POST /applications`):** `college`, optional `applicationId, status, deadline, feePaid, refundBy, nextStep`, and `id` when editing; one per user and college. `POST /applications/:id/delete` removes it.

## ML Experiments & Metrics
Not applicable.

## Known Bugs & Gotchas
Found by reading the code, not by running it. Paths are under `nodejs-website/src/`.
- Old `.env` values are still in pushed git history (`013c790`); treat them as leaked until rotated
- Apparently unused: `routes/auth.js`, `controllers/index.js`, `models/index.js` (ESM syntax in a CommonJS package), `views/home.hbs`, `views/index.html`
- `website/package.json` lists `bcryptjs`, while the code requires `bcrypt`; run from `nodejs-website/`
