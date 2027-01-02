# Turn CampusHelp into an admissions safety net

**Build the parts that stop a student losing a seat or money.** Those are verified deadlines with reminders, a full application tracker, a certificate checklist, and a guide through central counselling. Add seat cutoffs, true costs, scholarships and a first-30-days checklist next. Before any of that, change the leaked database login, stop storing Aadhaar numbers and let students save an incomplete profile. One date is fixed: most duties under India's data protection law start on **13 May 2027**, in the middle of admission season ([TaxGuru](https://taxguru.in/corporate-law/dpdp-act-status-2027-readiness.html)).

Facts below are linked. The tiers, effort sizes and build order are our judgement. Effort: **S** = a small change or one screen; **M** = new data plus several screens; **L** = many data sources or constant upkeep. Dates marked [2026] are last year's and only a guide for 2027. Legal points need a lawyer's confirmation.

## Fix or finish these first

| What exists now | What to do | Why | Effort |
|---|---|---|---|
| Old database login in pushed git history | Change the password now and check the access logs | Live risk to student data | S |
| Aadhaar stored, encrypted | Stop collecting it, delete stored numbers, make autofill skip the field | UIDAI, the Aadhaar authority, bars "offline verification" bodies from storing it except as the Act allows ([UIDAI](https://www.uidai.gov.in/images/The_Aadhaar_Authentication_and_Offline_Verifications_Regulations_2021.pdf)). Whether that covers an app like yours is **contested, not settled** ([LiveLaw](https://www.livelaw.in/lawschool/articles/normal-prudence-inside-uidai-broken-aadhaar-verification-framework-561758)) | S |
| Every profile field compulsory | "Required to apply, optional to save" | A Class 12 student has no board marks or JEE result yet, so Academics will not save | S |
| Chrome extension 2.2, tested on 1 Jan 2027 in Chromium on made-up forms only | Test it on 5-10 real college forms, then list it on the Chrome Web Store | Hands-on form help raised US college enrolment by 8.1 points; information alone did nothing measurable ([J-PAL](https://www.povertyactionlab.org/evaluation/role-application-assistance-and-information-college-decisions-results-hr-block-fafsa?lang=en)). Autofill software itself is untested | M |
| Dates table: 10 of 24 private colleges blank | Add source link, "last checked", and confirmed / tentative / not announced | JoSAA's Round 2 slipped a week in 2026 ([Careers360](https://news.careers360.com/josaa-round-2-seat-allotment-result-2026-out-at-josaa-nic-in-online-reporting-iit-nit-admissions/amp)) | M |
| Scheduled updater, now NIRF ranks only; admission dates are typed in by hand | Move it to a Render cron job, from US$1 a month ([Render](https://render.com/docs/cronjobs)). Set yourself a weekly date check in season | The free server sleeps after 15 idle minutes ([Render](https://render.com/docs/free)) | S |
| Chatbot, switched to Google's free Gemini API on 1 Jan 2027, not live yet | **Do not launch it to students on Gemini.** Pick a provider whose terms allow users under 18, or leave it off. Then answer dates and fees only from your own records, with a source | Google's terms bar apps likely to be accessed by under-18s, and free-tier chats may be read by reviewers ([Gemini API terms](https://ai.google.dev/gemini-api/terms)). College chatbots in California also gave wrong dates and office hours ([CalMatters](https://calmatters.org/education/higher-education/college-beat/2026/03/college-ai-chatbot/)) | M |

## MUST: without these it is not one-stop

JoSAA (Joint Seat Allocation Authority) fills IIT, NIT, IIIT and other centrally funded seats. CSAB (Central Seat Allocation Board) fills NIT-type seats left afterwards.

| Feature | Why | What it needs | Effort |
|---|---|---|---|
| **Extend the tracker** with status, deadline, fee paid, refund cut-off and next step | It stores only a college and an ID. Manipal kept **100% of the programme fee** after 31 July [2026] ([MAHE](https://www.manipal.edu/admissions/fee-refund-policy-2026-aicte-approved-programs-other-than-mba)) | New fields and a "seat and money at risk" view | S |
| **Personal deadline calendar with reminders** | April exams nearly overlap: JEE Main 2-7 Apr ([Careers360](https://news.careers360.com/jee-main-2027-notification-out-registration-begins-jeemain-nta-nic-in-session-1-exam-dates-eligbility-registration-fee/amp)), MET 14-15 Apr, tentative ([Deccan Herald](https://www.deccanherald.com/education/mahe-announces-met-2027-schedule-phase-1-exams-from-april-14-4271208)), BITSAT 20-22 Apr ([CareerIndia](https://www.careerindia.com/news/bitsat-2027-registration-begins-for-b-e-b-pharm-m-sc-admissions-070869.html)) | Calendar export (.ics file or subscribed link), then web push. iPhones need the site added to the Home Screen ([WebKit](https://webkit.org/?p=13878)) | M |
| **Certificate and document checklist** per student | OBC-NCL and EWS students without a certificate issued after 1 April 2026 **lost Round 1 seats** ([ALLEN](https://news.allen.in/josaa-counselling-2026-second-round-seat-allocation-released/amp/)). One NIT's reporting list runs to about 20 items ([NIT Mizoram](https://nitmz.ac.in/wp-content/uploads/2026/08/DOCUMENTS-TO-BE-SUBMITTED-DURING-PHYSICAL-REPORTING-B.-TECH.pdf)) | Rules by category, gap year and hostel; "get this by" dates | M |
| **JoSAA and CSAB guide** | An unanswered query cancels the seat ([JoSAA rules](https://cdnbbsr.s3waas.gov.in/s313111c20aee51aeb480ecbd988cd8cc9/uploads/2026/06/20260601632081678.pdf)). A CSAB allotment cancels the old seat automatically ([CSAB brochure](https://www.nituk.ac.in/uploads/topics/Information%20Brochure%20CSAB%202026%20Special%20Rounds.pdf)) | Freeze / Float / Slide explainer and a task list per round | M |
| **Parental consent and privacy duties** | Under 18 counts as a child. Verifiable parental consent is needed, and the education exemption may not cover you ([Khaitan](https://www.khaitanco.com/sites/default/files/2025-11/ERGO%20-%20Digital%20Personal%20%20Data%20Protection%20Rules%20-%2015%20November%202025.pdf)) | Extend your consent record: age check, proof of parent consent, breach plan, retention rule | M |

Refund dates conflict, so show the college's own rule first, then both regulators' dates, and never promise a refund. **AICTE** (technical education) gave a full refund to **31 July** [2026] ([CSR Journal](https://thecsrjournal.in/aicte-has-revised-the-academic-calendar-extending-admission-deadlines-to-streamline-the-process-for-students)); **UGC** (universities) says **30 September** [2026] ([Patrika](https://www.patrika.com/en/education-news/ugc-new-guideli-students-can-get-fees-back-from-colleges-colleges-will-have-to-return-full-amount-know-the-rules-20090202)).

## SHOULD: what students will expect or value next

| Feature | Why | What it needs | Effort |
|---|---|---|---|
| **Branch cutoff explorer** | JoSAA keeps past ranks, and other developers have exported them ([example](https://pardhavmaradani.github.io/posts/josaa-sql-interface)) | Check JoSAA's reuse policy. Store quota, category, gender pool and round. Add "state of Class 12" to the profile. JoSAA omits most private colleges | M |
| **Rank-to-branch ranges** | Expected, but not a differentiator: Physics Wallah and others already have one ([PW](https://www.pw.live/iit-jee/exams/jee-college-predictor-2026)) | Likely / borderline / unlikely, tested on a past year. IITs need a JEE Advanced rank, which you do not collect | M |
| **True cost card** | One IIT Madras seat costs **Rs 41,402 to Rs 1,41,402** at first payment, depending on income and category, before hostel charges ([IIT Madras](https://fees.iitm.ac.in/assets/circular/fees_structure_2026_admission_ug_pg.pdf)) | Yearly hand-checked fee PDFs; start with IITs and NITs | L |
| **Scholarship matcher**, 10-15 schemes | The PM-USP scheme paid 75,125 fresh awards against 82,000 places in 2025-26, despite 145,325 applications ([Careers360](https://news.careers360.com/thousands-higher-ed-scholarship-slots-vacant-sc-st-obc-pm-yasasvi-usp-ishan-uday-dst-inspire-aicte-ugc-pg-nsp-portal-govt-data)). | Income band, disability and other-aid fields, all optional. Say "likely, check", not "eligible" | M |
| **Loan check** | PM Vidyalaxmi gives collateral-free loans at 1,425 listed institutions ([PIB](https://static.pib.gov.in/WriteReadData/specificdocs/documents/2026/jul/doc2026729936401.pdf)) | Yes/no flag per college, income band, document list, official link | S |
| **First-30-days checklist** | The anti-ragging undertaking is due every year from student and parent ([Careers360](https://news.careers360.com/ugc-asks-colleges-make-it-mandatory-for-students-parents-submit-anti-ragging-undertaking-every-year/amp)). About 34% of surveyed students felt like outsiders on campus ([India.com](https://www.india.com/education/9-students-had-suicidal-thoughts-34-felt-excluded-on-campus-sc-survey-8531331/)) | Static page: anti-ragging helpline 1800-180-5522, Tele-MANAS mental health line 14416 ([PIB](https://www.pib.gov.in/PressReleseDetailm.aspx?PRID=2321522)), scholarship renewal, APAAR | S |
| **"We never sell your number" promise** | Some Shiksha users complain of unstoppable calls ([ConsumerComplaints](https://www.consumercomplaints.in/shiksha-com-b115449), self-selected and dated) | A clear public statement, kept true | S |

**APAAR** is the government's 12-digit student ID. Tell students about it, but do not collect it. Mumbai University requires it for exam hall tickets ([Careers360](https://news.careers360.com/mumbai-university-mu-apaar-abc-ids-aadhaar-authentication-extends-special-facilitation-camp-address-issues-students-exams-2026-27/amp)). The Supreme Court has restricted passing data collected under the scheme to private entities ([order](https://api.sci.gov.in/supremecourt/2026/28929/28929_2026_1_12_72179_Order_20-Jul-2026.pdf)).

## CAN: later, once the core works

| Feature | Why, and the catch | Effort |
|---|---|---|
| State counselling, one state at a time | State rounds overlap with JoSAA and CSAB. Uttar Pradesh ran July to August [2026] ([Careers360](https://news.careers360.com/uptac-couselling-2026-schedule-out-btech-integrated-mtech-bdes-admissions-seat-allotment-aktu/amp)). | L |
| Exam shortlist with total fees and clash warnings | A typical shortlist costs Rs 10,450 in form fees ([Masai](https://www.masaischool.com/resources/engineering-entrance-exam-fees-2027/index.md)) | M |
| Hindi, then other languages | The chair of a Supreme Court task force called language "definitely a barrier" ([Careers360](https://news.careers360.com/student-suicide-ntf-mental-health-survey-16-lakh-ragging-sc-st-obc-vacancy-scholarship-iit-engineering-medical-law-college-chief/amp)) | M |
| Read-only share link for parents | Cheap. But adding parents to reminder texts made no significant difference in a US trial ([OES](https://oes.gsa.gov/assets/abstracts/1515-Summer-Melt.pdf)) | S |
| Small senior-student mentor pilot | Peer mentors helped in US trials ([study](https://econpapers.repec.org/RePEc:eee:jeborg:v:115:y:2015:i:c:p:144-160)). Labour-heavy | L |
| One more stream, such as CUET | A new dataset to maintain. Stay with engineering for 2027 | L |

## Skip these

- **Submitting forms or storing exam passwords.** The exam agency tells candidates not to share passwords ([NTA 2026 bulletin](https://cdnbbsr.s3waas.gov.in/s3f8e59f4b2fe7c5705bf878bbd494ccdf/uploads/2025/11/202511021649722475.pdf)). Autofill should fill on a click, never submit, pay or log in.
- **A formal common application.** It needs an agreement with every college, and CollegeDekho already markets one ([CollegeDekho](https://www.collegedekho.com/caf/home/)). Say "prepare once, fill anywhere" instead.
- **Selling leads or earning loan commission.** It would break your best trust claim.
- **An "AI predictor" with an accuracy figure.** We found no independently published accuracy for any Indian predictor.
- **SMS for now.** Sender registration alone costs about Rs 5,900 a year ([SMSGatewayHub, a vendor](https://crm.smsgatewayhub.com/knowledge-base/article/dlt-registration-guide-2026-costs-process-requirements-smsgatewayhub)).
- **DigiLocker integration for now.** It requires a registered organisation ([API Setu](https://cf-media.api-setu.in/resources/Partners-SOP.pdf)) and a yearly audit ([terms](https://cf-media.api-setu.in/resources/DigiLocker-Terms-of-User-Requester-june-2025.pdf)). Write a how-to guide instead.

## Build order for 2027

| When | Build | Date that drives it |
|---|---|---|
| This week | Database login, Aadhaar removal, partial save | JEE Main Session 2 registration runs 5 Jan to 3 Feb ([NTA](https://cdnbbsr.s3waas.gov.in/s3f8e59f4b2fe7c5705bf878bbd494ccdf/uploads/2026/10/202610241890224107.pdf)) |
| January to February | Tracker, verified dates, calendar export, real-form extension tests | MET closes 15 Mar, BITSAT 23 Mar, VITEEE 31 Mar ([Masai](https://www.masaischool.com/resources/engineering-entrance-exam-calendar-2027/index.md)) |
| March | Certificate checklist, web push, lawyer's review | New OBC-NCL/EWS certificates probably needed from **1 April 2027**; confirm in the 2027 rules |
| April to 12 May | Parental consent and privacy work, cutoff explorer | Data law duties start 13 May; JEE Advanced is 23 May ([CollegePravesh](https://www.collegepravesh.com/news/jee-advanced-2027-on-screen-calculator-announced/)) |
| Before June | JoSAA/CSAB guide, loan check, scholarship matcher, first cost cards | JoSAA opened 2 June [2026] ([schedule](https://www.nitm.ac.in/nitm_files/pdf/josaa-schedule-2026-6a1d4373ad1a6.pdf)); scholarship portal opened 1-2 June [2026] ([NSP](https://scholarships.gov.in/public/All-Scholarships)) |
| July to August | First-30-days checklist; fix what students report | First-year classes began 17 August [2026] |

If time runs short, drop cost cards and rank ranges first, never the calendar, checklist or consent work.

## Decisions you need to make

1. **Compulsory fields.** On 31 December 2026 you asked for all fields to be compulsory. We recommend "required to apply, optional to save": show what is missing, and block only the application that needs it.
2. **Email.** You declined Brevo. Calendar export and web push cover reminders, but password reset stays hidden without email, so forgetful students are locked out. Reconsider it for that alone?
3. **Aadhaar.** Delete it fully (our recommendation), or keep the last four digits?
4. **Income.** Will you stay free of college and lender money?
5. **Legal review.** Who will confirm the parental consent method, existing Aadhaar data, and how account deletion fits the one-year retention rule?
6. **Chatbot.** Leave it off, or pay for a provider that permits under-18 users? Most Class 12 students are 17 or 18.

## What this evidence cannot tell you

- **Demand is unproven.** We have no usage data or interviews. Watch 5-10 applicants fill two real forms, with and without the extension.
- **The trial evidence is from the US.** Two trials covering over 800,000 students found generic reminders had no effect ([NBER](https://www.nber.org/papers/w26158)). Tie reminders to a student's own colleges and do not promise outcomes.
- **Several 2027 dates are missing.** CUET, KCET, WBJEE, JoSAA, CSAB and state counselling had not announced theirs. VITEEE exam dates and the MET schedule, apart from its application deadline, are tentative.
- **Some sources are second-hand.** We read the data protection rules through law-firm and tax summaries, and the AICTE and UGC refund dates through news reports. Check the originals first.
- **Competitor coverage is partial.** We could not verify every rival's features, so do not claim to be the only one.
