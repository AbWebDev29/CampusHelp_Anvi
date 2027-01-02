// PM Vidyalaxmi: which colleges on our list were found in the eligible-institution list that a public bank published.
// That list names 1,032 institutions and carries no date; the government counted 1,425 in July 2026, so "not found" is not "no".
const LIST = { url: 'https://www.iob.bank.in/documents/d/guest/list_of_1032_QHEIs_eligibile', name: 'Indian Overseas Bank list of 1,032 institutions' };
const SCHEME = { url: 'https://static.pib.gov.in/WriteReadData/specificdocs/documents/2026/jul/doc2026729936401.pdf', name: 'Government note, July 2026' };
const PORTAL = 'https://pmvidyalaxmi.co.in/Index.aspx';
const NOT_FOUND = ['bms', 'dsce'];
// The campus or unit that the list names, where that is narrower than our entry
const CAMPUS = {
  vit: 'Vellore and Chennai campuses', bits: 'Pilani, Goa and Hyderabad campuses', amity: 'Amity University, Uttar Pradesh', srm: 'Chennai',
  amrita: 'Coimbatore', soa: 'Institute of Technical Education and Research', symbiosis: 'Pune, and Symbiosis Institute of Technology, Hyderabad'
};
const CHECKED_ON = '2027-01-01';

module.exports = { LIST, SCHEME, PORTAL, NOT_FOUND, CAMPUS, CHECKED_ON };
