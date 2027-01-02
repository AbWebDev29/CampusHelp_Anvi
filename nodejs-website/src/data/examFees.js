// Application fee for one attempt, in rupees, for Indian candidates at centres in India. year is the admission
// year the figure was published for: anything before 2027 is shown as last year's. No source, no figure.
const CHECKED_ON = '2027-01-02';
const MASAI = 'https://www.masaischool.com/resources/engineering-entrance-exam-fees-2027';
const flat = (amount) => () => amount;

const FEES = {
  'jee-main': {
    year: 2027, per: 'one session, Paper 1', sourceName: 'NTA notice',
    source: 'https://cdnbbsr.s3waas.gov.in/s3f8e59f4b2fe7c5705bf878bbd494ccdf/uploads/2026/10/202610241890224107.pdf',
    amount: ({ gender, category, pwd }) => {
      if (pwd || gender === 'Third gender' || category === 'SC' || category === 'ST') return 500;
      if (gender === 'Female') return 800;
      return category === 'EWS' || category === 'OBC-NCL' ? 900 : 1000;
    }
  },
  bitsat: { year: 2026, per: 'one session', source: MASAI, sourceName: 'Masai, citing the BITSAT 2026 brochure', amount: ({ gender }) => (gender === 'Female' || gender === 'Third gender' ? 3100 : 3600) },
  viteee: { year: 2027, per: 'one application', source: MASAI, sourceName: 'Masai, citing VIT', amount: flat(1450) },
  srmjeee: { year: 2027, per: 'one phase', source: MASAI, sourceName: 'Masai, citing the SRMJEEE FAQ', amount: flat(1400) },
  comedk: { year: 2026, per: 'one application, plus bank charges', source: MASAI, sourceName: 'Masai, citing the COMEDK 2026 brochure', amount: flat(1950) },
  aeee: { year: 2027, per: 'one application', source: MASAI, sourceName: 'Masai, citing Amrita', note: '₹500 if you apply only with a JEE Main percentile.', amount: flat(1300) },
  met: { year: 2027, per: 'B.Tech, application and test', sourceName: 'Careers360', source: 'https://news.careers360.com/met-2027-application-form-begins-manipal-edu-manipal-academy-registration-last-date-fees-eligibility-exam-date', amount: flat(2000) }
};

module.exports = { FEES, CHECKED_ON };
