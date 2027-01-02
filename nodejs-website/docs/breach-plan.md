# If student data is exposed

Use this when data may have been seen, changed or lost by someone who should not have access. Not legal advice: the
timings come from a [summary of the DPDP Rules](https://www.khaitanco.com/sites/default/files/2025-11/ERGO%20-%20Digital%20Personal%20%20Data%20Protection%20Rules%20-%2015%20November%202025.pdf), whose main duties start on 13 May 2027. Have a lawyer check them.

**In charge:** Anvi. **Backup person:** _not chosen yet_.

## First hour: stop it
1. Write down the time you found out and how. Keep notes from here on.
2. In Atlas: change the database user's password, and limit network access.
3. In Render: update `MONGODB_URI`, then change `SECRET_KEY` (this logs everyone out).
4. Do **not** change `DATA_KEY`: stored Aadhaar numbers and documents could no longer be read. If it leaked, plan a re-encryption first.
5. Do not delete anything. Save the Render logs and the Atlas access history.

## Same day: find out
- Which collections: `users`, `datas`, `studentdocuments`, `applications`, `plans`, `parentconsents`, `messages`?
- How many students, and how many under 18?
- Were encrypted fields taken together with `DATA_KEY`?

## Without delay: tell people
Tell every affected student, and the parent of each one under 18, what happened and when, what it may mean for them, what you have
done, what they should do, and how to reach you. Put the same message on the welcome page, since not all emails can be sent from the app.

Tell the Data Protection Board without delay, then send the full details within 72 hours of finding out: what happened, why, who was
affected, what was done, and how it will be prevented.

## Afterwards
- Fix the cause and add a test for it.
- Keep the notes and logs for at least one year.

## Keeping less data
`npm run retention` lists accounts unused for 24 months. `npm run retention -- --delete` removes them. Run it every January.
