// First-payment cards, copied by hand from each college's own fee document. Amounts are rupees.
// Add a college only after its rows add up to the total printed in the document.
// for: general (General, EWS, OBC-NCL) or reserved (SC, ST, PwD). income: 'low' up to 1 lakh, 'mid' 1 to 5 lakh, 'high' above 5 lakh, or null for any.
const CHECKED_ON = '2027-01-01';

const row = (group, income, amount) => ({ group, income, amount });
const FEES = [
  { id: 'iit-madras', year: '2026 entry', source: 'https://fees.iitm.ac.in/assets/circular/fees_structure_2026_admission_ug_pg.pdf',
    rows: [row('general', 'high', 141402), row('general', 'mid', 74735), row('general', 'low', 41402), row('reserved', null, 41402)],
    includes: 'First semester, one-time fees of ₹21,000, hostel seat rent of ₹7,500 and a refundable deposit of ₹5,000.',
    missing: 'Mess charges were not in the circular.' },
  { id: 'iit-hyderabad', year: '2026 entry', source: 'https://www.iith.ac.in/academics/assets/files/fee/2026/jan-jun-2026/Fee_Structure_Jul-Dec2026Semester_15.05-1.pdf',
    rows: [row('general', null, 168993), row('reserved', null, 68993)],
    includes: 'First semester, one-time fees, hostel of ₹18,000, mess of ₹14,430 and a refundable deposit of ₹6,000.',
    missing: 'The document shows no lower rate by income. Ask the college about tuition remission.' },
  { id: 'iit-delhi', year: '2025 entry', source: 'https://home.iitd.ac.in/uploads/ug/25-26/Fee%20Structure_2025-26_UG%20Entry%20Students.pdf',
    rows: [row('general', 'high', 131000), row('general', 'mid', 64333), row('general', 'low', 31000), row('reserved', null, 31000)],
    includes: 'First semester with hostel residence of ₹8,600 and a refundable deposit of ₹8,000.',
    missing: 'This is the 2025 document. The 2026 one was not found. Mess charges are not listed.' },
  { id: 'nit-warangal', year: '2026 entry', source: 'https://nitw.ac.in/api/static/files/ug_2026_2026-7-18-22-10-35.pdf', hostel: 46000,
    rows: [row('general', 'high', 105000), row('general', 'mid', 63333), row('general', 'low', 42500), row('reserved', null, 42500)],
    includes: 'First semester and one-time fees of ₹30,000.',
    missing: 'Hostel of ₹31,000 and a mess advance of ₹15,000 are paid separately.' },
  { id: 'nit-trichy', year: '2026 entry', source: 'https://www.nitt.edu/home/admissions/btech/Admission_Notice_JoSAA_and_CSAB_2026-27_(Online).pdf', hostel: 59950,
    hostelSource: 'https://www.nitt.edu/home/students/facilitiesnservices/hostelsnmess/HOSTEL-FEES-ODD-SEMESTER-2026-27_Newly_Admitted.pdf',
    rows: [row('general', null, 125550), row('reserved', null, 63050)],
    includes: 'Institute fee at admission.',
    missing: 'Hostel and a five-month mess advance come to ₹59,950 more, of which ₹4,000 is refundable. Students due tuition remission pay in full and are refunded later.' }
];

module.exports = { FEES, CHECKED_ON };
