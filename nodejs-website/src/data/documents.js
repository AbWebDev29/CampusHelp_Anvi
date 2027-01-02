// The certificate checklist. Rules are the 2026 ones with their source; the "have it by" days are our suggestion,
// set before JoSAA registration, which opened on 2 June in 2026.
const NIT_TRICHY = { url: 'https://www.nitt.edu/home/admissions/btech/Admission_Notice_JoSAA_and_CSAB_2026-27_(Online).pdf', name: 'NIT Trichy 2026 notice' };
const NIT_MIZORAM = { url: 'https://nitmz.ac.in/wp-content/uploads/2026/08/DOCUMENTS-TO-BE-SUBMITTED-DURING-PHYSICAL-REPORTING-B.-TECH.pdf', name: 'NIT Mizoram 2026 list' };
const NIT_SRINAGAR = { url: 'https://fossclub.nitsri.ac.in/uploaded_files/Documents_required_during_physical_reporting_Admission-2026.pdf', name: 'NIT Srinagar 2026 list' };
const JOSAA_RULES = { url: 'https://cdnbbsr.s3waas.gov.in/s313111c20aee51aeb480ecbd988cd8cc9/uploads/2026/06/20260601632081678.pdf', name: 'JoSAA 2026 rules' };
const JOSAA_FAQ = { url: 'https://cdnbbsr.s3waas.gov.in/s313111c20aee51aeb480ecbd988cd8cc9/uploads/2026/06/202606012097665346.pdf', name: 'JoSAA 2026 FAQ' };

const EARLY = '2027-04-30';
const BEFORE_JOSAA = '2027-05-25';
const REPORTING = '2027-07-15';

const DOCUMENTS = [
  { id: 'cat-obc', group: 'Certificates that take time', for: { category: ['OBC-NCL'] }, by: BEFORE_JOSAA, title: 'OBC-NCL certificate, newly issued',
    why: 'In 2026 it had to be issued on or after 1 April 2026. Expect the same rule with 1 April 2027 and apply in the first week of April. Check the 2027 rules. Without it, a category seat is cancelled.', source: NIT_TRICHY },
  { id: 'cat-obc-declaration', group: 'Certificates that take time', for: { category: ['OBC-NCL'] }, by: BEFORE_JOSAA, title: 'OBC-NCL declaration form', why: 'Use the format JoSAA publishes for the year.', source: NIT_TRICHY },
  { id: 'cat-ews', group: 'Certificates that take time', for: { category: ['EWS'] }, by: BEFORE_JOSAA, title: 'EWS certificate, newly issued',
    why: 'In 2026 it had to be issued on or after 1 April 2026. Expect the same rule with 1 April 2027 and apply in the first week of April. Check the 2027 rules. Without it, a category seat is cancelled.', source: NIT_TRICHY },
  { id: 'cat-sc', group: 'Certificates that take time', for: { category: ['SC', 'ST'] }, by: EARLY, title: 'SC or ST certificate', why: 'Check that your caste or tribe is on the central list for your state. Without a valid certificate you are treated as General.', source: JOSAA_RULES },
  { id: 'income', group: 'Certificates that take time', by: BEFORE_JOSAA, title: 'Family income certificate', optional: 'If you will ask for a fee waiver or scholarship',
    why: 'NIT Srinagar accepted only certificates issued on or after 1 April 2026, or ones that could be verified online. Ask for it in April along with any category certificate.', source: NIT_SRINAGAR },
  { id: 'disability', group: 'Certificates that take time', by: EARLY, title: 'Disability certificate and UDID card', optional: 'If it applies to you', why: 'With a valid UDID card, checking is online. Without one you have to visit a verification centre.', source: JOSAA_FAQ },
  { id: 'medical', group: 'Certificates that take time', by: BEFORE_JOSAA, title: 'Medical fitness certificate', why: 'Use the JoSAA format, signed by a registered doctor.', source: NIT_TRICHY },
  { id: 'gap', group: 'Certificates that take time', for: { gapYear: true }, by: BEFORE_JOSAA, title: 'Gap year affidavit', why: 'Ask your college for its own format. It is usually made on stamp paper.', source: NIT_MIZORAM },

  { id: 'ten', group: 'School and exam papers', by: BEFORE_JOSAA, title: 'Class 10 marksheet or certificate', why: 'Also your proof of date of birth.', source: NIT_TRICHY },
  { id: 'twelve', group: 'School and exam papers', by: BEFORE_JOSAA, title: 'Class 12 marksheet and certificate', why: 'If the originals are late, ask about a DigiLocker copy attested by your principal.', source: NIT_TRICHY },
  { id: 'admit', group: 'School and exam papers', by: BEFORE_JOSAA, title: 'JEE Main admit card and score card', why: 'Download both while the exam site still offers them.', source: NIT_TRICHY },
  { id: 'photos', group: 'School and exam papers', by: BEFORE_JOSAA, title: 'Passport photos and a scanned signature', why: 'Keep small image files as well as prints. NIT Mizoram asked for about 100 KB and 50 KB.', source: NIT_MIZORAM },
  { id: 'bank', group: 'School and exam papers', by: BEFORE_JOSAA, title: 'Cancelled cheque or passbook page', why: 'Refunds are paid to this account.', source: { url: 'https://www.nituk.ac.in/uploads/topics/Information%20Brochure%20CSAB%202026%20Special%20Rounds.pdf', name: 'CSAB 2026 brochure' } },

  { id: 'allotment', group: 'For reporting at the college', by: REPORTING, title: 'Seat allotment and seat acceptance letters', why: 'Print them after you accept the seat.', source: NIT_MIZORAM },
  { id: 'transfer', group: 'For reporting at the college', by: REPORTING, title: 'School leaving or transfer certificate', why: 'Ask your school before it closes for the summer.', source: NIT_MIZORAM },
  { id: 'migration', group: 'For reporting at the college', by: REPORTING, title: 'Migration certificate', why: 'Issued by your board.', source: NIT_MIZORAM },
  { id: 'character', group: 'For reporting at the college', by: REPORTING, title: 'Character certificate', why: 'From the last school you attended.', source: NIT_MIZORAM },
  { id: 'id', group: 'For reporting at the college', by: REPORTING, title: 'Your photo ID, and a parent’s', why: 'Carry the originals. CampusHelp does not need a copy of either.', source: NIT_MIZORAM },
  { id: 'ragging', group: 'For reporting at the college', by: REPORTING, title: 'Anti-ragging undertaking', why: 'Student and parent fill it in online at antiragging.in, every year.', source: NIT_MIZORAM },
  { id: 'hostel', group: 'For reporting at the college', for: { hostel: true }, by: REPORTING, title: 'Hostel and mess forms', why: 'Use the format on your college’s admission page.', source: NIT_MIZORAM }
];

// The documents that apply, given { category, gapYear, hostel }. An unknown category keeps every category certificate.
function documentsFor({ category, gapYear, hostel } = {}) {
  const answers = { gapYear, hostel };
  return DOCUMENTS.filter((item) => {
    const rule = item.for || {};
    if (rule.category && category && !rule.category.includes(category)) return false;
    return ['gapYear', 'hostel'].every((key) => !rule[key] || answers[key]);
  });
}

module.exports = { DOCUMENTS, documentsFor };
