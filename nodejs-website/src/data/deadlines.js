// Exam dates, checked by hand against the linked source. Never add a date without a source.
// status: confirmed (announced as final) or tentative (the source says it may change).
// colleges: ids from public/js/colleges.js whose applicants need this exam.
const CHECKED_ON = '2027-01-01';
const JEE_NOTICE = 'https://cdnbbsr.s3waas.gov.in/s3f8e59f4b2fe7c5705bf878bbd494ccdf/uploads/2026/10/202610241890224107.pdf';
const BITSAT = 'https://www.careerindia.com/news/bitsat-2027-registration-begins-for-b-e-b-pharm-m-sc-admissions-070869.html';
const MET = 'https://www.deccanherald.com/education/mahe-announces-met-2027-schedule-phase-1-exams-from-april-14-4271208';
const VITEEE = 'https://viteee.vit.ac.in/';
const SRM = 'https://webstor.srmist.edu.in/web_assets/downloads/2027/srmjeee-2027-faqs.pdf';

const d = (id, title, day, more = {}) => ({ id, title, day, end: day, status: 'confirmed', ...more });
const tentative = { status: 'tentative' };

const EXAMS = [
  { id: 'jee-main', name: 'JEE Main', everyone: true, source: JEE_NOTICE, sourceName: 'NTA notice', dates: [
    d('jm1-exam', 'JEE Main Session 1 exam', '2027-01-20', { end: '2027-01-28', note: '20 to 24 and 28 January' }),
    d('jm2-open', 'JEE Main Session 2 registration opens', '2027-01-05'),
    d('jm2-close', 'JEE Main Session 2 registration and fee close', '2027-02-03', { deadline: true, note: '11:50 pm. Late registration runs 4 to 7 February with a ₹500 late fee' }),
    d('jm2-late', 'JEE Main Session 2 late registration closes', '2027-02-07', { deadline: true, note: '₹500 late fee, 11:50 pm' }),
    d('jm2-fix', 'JEE Main Session 2 correction window', '2027-02-08', { end: '2027-02-10' }),
    d('jm2-admit', 'JEE Main Session 2 admit card', '2027-03-25'),
    d('jm2-exam', 'JEE Main Session 2 exam', '2027-04-02', { end: '2027-04-07' })
  ] },
  { id: 'jee-advanced', name: 'JEE Advanced', everyone: true, source: 'https://www.collegepravesh.com/news/jee-advanced-2027-on-screen-calculator-announced/', sourceName: 'CollegePravesh', missing: 'Registration dates are not announced yet. Watch jeeadv.ac.in.', dates: [
    d('ja-exam', 'JEE Advanced exam', '2027-05-23')
  ] },
  { id: 'bitsat', name: 'BITSAT', colleges: ['bits'], source: BITSAT, sourceName: 'CareerIndia', dates: [
    d('bits1-close', 'BITSAT Session 1 (or both) application closes', '2027-03-23', { deadline: true }),
    d('bits-fix', 'BITSAT correction window', '2027-03-29', { end: '2027-03-30' }),
    d('bits1-exam', 'BITSAT Session 1 exam', '2027-04-20', { end: '2027-04-22' }),
    d('bits2-close', 'BITSAT Session 2 application closes', '2027-05-03', { deadline: true, note: 'Opens 21 April' }),
    d('bits2-exam', 'BITSAT Session 2 exam', '2027-05-27', { end: '2027-05-29' })
  ] },
  { id: 'viteee', name: 'VITEEE', colleges: ['vit'], source: VITEEE, sourceName: 'VIT', dates: [
    d('vit-close', 'VITEEE application closes', '2027-03-31', { deadline: true }),
    d('vit-exam', 'VITEEE exam', '2027-04-27', { end: '2027-05-02', ...tentative })
  ] },
  { id: 'met', name: 'MET (Manipal)', colleges: ['manipal'], source: MET, sourceName: 'Deccan Herald', missing: 'The Phase 2 application deadline is not announced yet.', dates: [
    d('met1-close', 'MET Phase 1 application closes', '2027-03-15', { deadline: true, note: '11 pm' }),
    d('met1-exam', 'MET Phase 1 exam', '2027-04-14', { end: '2027-04-15', ...tentative }),
    d('met2-exam', 'MET Phase 2 exam', '2027-05-15', { end: '2027-05-16', ...tentative })
  ] },
  { id: 'srmjeee', name: 'SRMJEEE', colleges: ['srm'], source: SRM, sourceName: 'SRMIST FAQ', dates: [
    d('srm1-close', 'SRMJEEE Phase 1 application closes', '2027-04-02', { deadline: true }),
    d('srm1-exam', 'SRMJEEE Phase 1 exam', '2027-04-17', { end: '2027-04-18' }),
    d('srm2-close', 'SRMJEEE Phase 2 application closes', '2027-06-04', { deadline: true }),
    d('srm2-exam', 'SRMJEEE Phase 2 exam', '2027-06-19', { end: '2027-06-20' })
  ] },
  { id: 'comedk', name: 'COMEDK UGET', colleges: ['rvce', 'ramaiah', 'bms', 'dsce'], source: 'https://www.comedk.org/uploads/Notification-of-UG-Entrance-Test-Date.pdf', sourceName: 'COMEDK notice', missing: 'The application dates are not announced yet.', dates: [
    d('comedk-exam', 'COMEDK UGET exam', '2027-05-08')
  ] },
  { id: 'aeee', name: 'AEEE (Amrita)', colleges: ['amrita'], source: 'https://aeee.amrita.edu/', sourceName: 'Amrita', missing: 'The last date to apply is not announced yet.', dates: [
    d('aeee-exam', 'AEEE exam window', '2027-04-15', { end: '2027-05-07', ...tentative })
  ] },
  { id: 'cuet', name: 'CUET (UG)', source: 'https://www.nta.gov.in/exams/cuet/', sourceName: 'NTA', missing: 'The 2027 dates are not announced yet. Watch nta.gov.in/exams/cuet.', dates: [] }
];

// Looked for on the day above and not found.
const NOT_ANNOUNCED = ['JoSAA counselling', 'CSAB special rounds', 'KCET', 'WBJEE', 'CUET', 'State counselling'];

module.exports = { EXAMS, NOT_ANNOUNCED, CHECKED_ON };
