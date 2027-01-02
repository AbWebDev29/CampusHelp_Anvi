# Tracker

## In Progress
- [ ] None

## To Do
- [ ] Review the roadmap CAN features, then commit with the MUST and SHOULD work (run `npm install` first)
- [ ] Have a Hindi speaker check the translation (nav, guides hub, first 30 days, parent share page)
- [ ] Mentor pilot needs people: see `docs/mentor-pilot.md`
- [ ] Check 2027 fees in `data/examFees.js` (BITSAT, COMEDK are 2026; JEE Advanced, CUET unknown) and 2027 UPTAC dates and freeze/float rules in `data/stateCounselling.js`
- [ ] CUET stream needs college and admission data (only the exam entry exists)
- [ ] Do not set `GEMINI_API_KEY`: Gemini's terms bar apps likely to be used by under-18s. Decide on the chatbot
- [ ] Commit and push the contact form, extension 2.2 and the Gemini chatbot (in the working tree)
- [ ] Run `npm run encrypt:aadhaar` once with Render's `DATA_KEY` (the key is set on Render as of 2027-01-01)
- [ ] Try the extension on a real college form (tested 2027-01-01 in Chromium on made-up forms only)
- [ ] Commit and push the roadmap MUST and SHOULD features (in the working tree), after `npm install`
- [ ] Decide on the roadmap's "Fix first" table (not built)
- [ ] Ask JoSAA for permission to republish cutoffs, then remove `cutoffs.json` from `.gitignore`. Until then `/cutoffs` shows results only locally
- [ ] Load 2026 cutoffs (the public copy used ends at 2025) with `npm run import:cutoffs`
- [ ] Have a lawyer check the parent consent flow and `docs/breach-plan.md` before 2027-05-13; name a backup person in the plan
- [ ] Update `data/deadlines.js`, `counselling.js`, `documents.js` when the 2027 JoSAA, CSAB and state dates come out

## Blocked
- [ ] Delete the old Atlas database user or change its password (Anvi): its login is in pushed git history (`013c790`). The new `.env` uses a different cluster

## Done (Recent — Keep Last 10 Only)
- [x] [2027-01-02] Roadmap CAN: exam fee and clash shortlist, parent share link, UP counselling, partial Hindi, mentor sign-up, CUET exam entry; to be committed
- [x] [2027-01-02] Roadmap SHOULD: cutoffs with rank ranges, cost cards, scholarship matcher, loan check, first 30 days, never-sell promise; to be committed
- [x] [2027-01-02] Roadmap MUST: fuller tracker, deadlines with calendar link and push reminders, document checklist, JoSAA/CSAB guide, parent consent; to be committed
- [x] [2027-01-01] Anvi chatbot moved to Gemini's free tier (`services/gemini.js`); to be committed
- [x] [2027-01-01] Contact form saves messages (`POST /contact`, `messages` collection); to be committed
- [x] [2027-01-01] Extension 2.2: reads table-style forms, writes dates in the form's format, fills React radio buttons; to be committed
- [x] [2026-12-31] Aligned saved details, board list, 7 subjects, 3 address lines, exams inside Academics, extension download and steps (`ca9f495`)
- [x] [2026-12-31] Workspace table also holds entrance route, dates and status; separate admissions table removed (`9957264`)
- [x] [2026-12-31] Workspace: private colleges and comparison merged into one table (`3e72a42`)
- [x] [2026-12-31] Full college comparison inside the workspace (`views/partials/compare.hbs`, `ffc77ea`)
