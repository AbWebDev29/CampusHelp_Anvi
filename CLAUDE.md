# Project Rules

## Overview
- **Goal:** CampusHelp: students sign up, save a profile, copy its fields, and compare engineering colleges.
- **Stack:** ML: none | Backend: `Node.js, Express 5, express-session, bcrypt, dotenv (CommonJS)` | Frontend: `hbs views, plain CSS/JS, Chrome extension (Manifest V3)` | DB/Infra: `MongoDB via Mongoose 8`; infra TBD

## Repo Map
The app is in `nodejs-website/`.
- `nodejs-website/src/app.js` — entry point: DB connect, session, views, static files
- `nodejs-website/src/routes/` — `index.js` is the mounted router
- `nodejs-website/src/controllers/` — `authController.js` handles signup, login, logout; `applicationController.js` handles the tracker and the public compare page
- `nodejs-website/src/data/` — sourced facts: exam dates, documents, fees, loans, counselling rules; `cutoffs.json` is generated and not in git
- `nodejs-website/src/services/` — logic for tracker, calendar, reminders, consent, cutoffs, profile
- `nodejs-website/docs/breach-plan.md` — what to do if student data is exposed
- `nodejs-website/src/models/` — `user.js`, `data.js` (student profile), `application.js` (tracked applications), `db.js` (connection)
- `nodejs-website/src/views/` — `.hbs` pages
- `nodejs-website/src/public/` — `css/`, `js/` (college data is in `js/colleges.js`, used by both browser and server)
- `nodejs-website/src/my-autofill-extension/` — browser extension
- `nodejs-website/website/` — package manifests only

## Do Not Read Directly
- `.env*` (including `nodejs-website/.env`), `node_modules/`, `package-lock.json`, `.DS_Store`

## Key Commands
Run from `nodejs-website/`.
- Backend (dev): `npm run dev`
- Backend: `npm start` (port from `PORT`, default 3000)
- Frontend: served by the backend
- Test: `npm test` (`node --test`)
- College data update: `npm run update:colleges`
- Cutoffs: `npm run import:cutoffs`; send reminders now: `npm run send:reminders`; list unused accounts: `npm run retention`
- Lint/Format: TBD
- Build: none defined

## Hard Conventions
- Database URL comes from `MONGODB_URI` (credentials included); port from `PORT`; `SECRET_KEY` is optional (random per start if unset). Never print `.env` values.
- Protected routes use the `isAuthenticated` middleware in `routes/index.js`.
- Passwords are hashed with bcrypt before storage.
- Profiles hold sensitive personal data (Aadhaar number, contacts, marks): never log or expose it.
- Never invent deadlines, fees, cutoffs or scheme rules: add them in `data/` with a source, or say they are not known.
- New routes that save student data also use `consentController.requireConsent`.
- Keep diffs minimal. Never commit secrets.

## Session Handoff
- Start sessions with `/continue`; save state and close with `/wrap-up`.
- State files: `CLAUDE.md` (rules), `tracker.md` (tasks), `writeup.md` (decisions & contracts), `snapshots/` (frozen logs).
