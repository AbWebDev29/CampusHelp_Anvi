// JoSAA and CSAB as they ran in 2026. The 2027 rules and dates are not published yet, so every page says "2026".
const SOURCES = {
  rules: 'https://cdnbbsr.s3waas.gov.in/s313111c20aee51aeb480ecbd988cd8cc9/uploads/2026/06/20260601632081678.pdf',
  schedule: 'https://www.nitm.ac.in/nitm_files/pdf/josaa-schedule-2026-6a1d4373ad1a6.pdf',
  csab: 'https://www.nituk.ac.in/uploads/topics/Information%20Brochure%20CSAB%202026%20Special%20Rounds.pdf',
  csabFees: 'https://engineering.careers360.com/articles/csab-2026-counselling-fee-security-deposit-refund-details'
};

const CHOICES = [
  { name: 'Freeze', means: 'You keep this seat and stop.', pick: 'You would not swap it for anything higher on your list.', catch: 'You cannot undo it in a later round.' },
  { name: 'Float', means: 'You keep this seat, but move up if any higher choice opens, at any institute.', pick: 'You want a better branch or a better institute.', catch: 'If you move up, the old seat is gone. You can change to Slide or Freeze later, except in the last round.' },
  { name: 'Slide', means: 'You keep this seat, but move up only to a better branch at the same institute.', pick: 'You like the institute and want another branch.', catch: 'You can change to Freeze later, except in the last round.' }
];

const BEFORE = [
  { id: 'b-register', text: 'Register on the JoSAA site and check every detail copied from your exam form.' },
  { id: 'b-choices', text: 'List every seat you would accept, best first. You are never offered a seat that is not on your list.' },
  { id: 'b-mock', text: 'Look at both mock allocations and reorder your choices.' },
  { id: 'b-documents', text: 'Upload your documents early, so that queries come before the rush.' },
  { id: 'b-lock', text: 'Lock your choices yourself before the closing time.' }
];

const ROUND = [
  { id: 'result', text: 'Open your result as soon as it is out.' },
  { id: 'accept', text: 'Accept the seat and pick Freeze, Float or Slide.' },
  { id: 'upload', text: 'Upload any document still missing.' },
  { id: 'fee', text: 'Pay the seat acceptance fee. Not paying counts as rejecting the seat.' },
  { id: 'query', text: 'Check for a document query every day and answer it. An unanswered query cancels the seat and ends your JoSAA chances.' }
];
const LATER = { id: 'withdraw', text: 'If you no longer want the seat, withdraw inside this round’s window and answer any query about it.' };

// Days of 2026
const ROUNDS = [
  { n: 1, result: '13 June', pay: '19 June', query: '22 June' },
  { n: 2, result: '23 June', pay: '27 June', query: '29 June', withdraw: '24 to 28 June' },
  { n: 3, result: '30 June', pay: '2 July', query: '4 July', withdraw: '1 to 3 July' },
  { n: 4, result: '5 July', pay: '7 July', query: '9 July', withdraw: '6 to 8 July' },
  { n: 5, result: '10 July', pay: '13 July', query: '15 July', withdraw: '11 to 14 July' },
  { n: 6, result: '16 July', pay: '20 July', query: '21 July', withdraw: '16 to 20 July, NIT, IIIT and similar seats only' }
].map((round) => ({ ...round, tasks: [...ROUND, ...(round.withdraw ? [LATER] : [])].map((task) => ({ ...task, id: `r${round.n}-${task.id}` })) }));

const AFTER = [
  { id: 'a-paf', text: 'NIT, IIIT and similar seats: pay the partial admission fee (22 to 24 July in 2026). Not paying counts as rejecting the seat.' },
  { id: 'a-instructions', text: 'Read your institute’s own joining instructions. Each one sets its own dates, fees and forms.' },
  { id: 'a-others', text: 'Withdraw from any other college where you paid, before its refund cut-off.' }
];

const CSAB = [
  { id: 'c-decide', text: 'Decide whether you would really swap. A new CSAB seat cancels your JoSAA seat automatically.' },
  { id: 'c-register', text: 'Register and pay by the deadline (28 July to 5 August in 2026).' },
  { id: 'c-choices', text: 'Fill your choices again. JoSAA choices do not carry over.' },
  { id: 'c-r1', text: 'Report online after Round 1 (6 to 10 August in 2026). Withdrawing was possible only in this round.' },
  { id: 'c-r2', text: 'Report online after Round 2 (12 to 14 August in 2026). Missing it loses the seat and the money.' }
];

const MONEY = [
  { what: 'JoSAA seat acceptance fee', general: '₹30,000', reserved: '₹15,000', note: '₹5,000 of it is a processing charge. The rest counts towards your admission fee.' },
  { what: 'Withdrawing in JoSAA on time', general: '₹7,000 kept', reserved: '₹7,000 kept', note: 'The rest is refunded.' },
  { what: 'Partial admission fee, NIT, IIIT and similar', general: '₹45,000', reserved: '₹20,000', note: 'Not refundable by JoSAA. It counts towards your admission fee.' },
  { what: 'CSAB special round enrolment', general: '₹40,000', reserved: '₹19,000', note: '₹5,000 is never refunded. Amounts are from a news report, so check csab.nic.in.' }
];

module.exports = { SOURCES, CHOICES, BEFORE, ROUNDS, AFTER, CSAB, MONEY };
