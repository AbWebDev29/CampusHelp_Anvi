// State counselling, one state at a time. Uttar Pradesh (UPTAC, run by AKTU) is the first.
// Rounds and fees are 2026's, as a guide. Nothing here is a 2027 date.
const UP = {
  name: 'Uttar Pradesh', body: 'UPTAC, run by AKTU', checkedOn: '2027-01-02', site: 'https://uptac.samarth.edu.in', helpline: '1800-1800-161',
  sources: {
    brochure: 'https://recbasti.ac.in/wp-content/uploads/2026/06/Information-Brochure.pdf',
    schedule: 'https://news.careers360.com/uptac-couselling-2026-schedule-out-btech-integrated-mtech-bdes-admissions-seat-allotment-aktu'
  },
  facts: [
    'B.Tech admission in these rounds uses your JEE Main rank.',
    'You need Class 12 with at least 45% in the required subjects (40% for SC and ST).',
    'The main rounds are for students who passed Class 12 in Uttar Pradesh, or whose parents are domiciled there. Others are considered in the special rounds.',
    'Registration costs ₹1,000, paid online.',
    'To confirm a seat in 2026 you paid ₹20,000 (General and OBC) or ₹12,000 (SC and ST). The fee is lost unless you withdraw within the dates in the schedule.',
    'Take category, domicile and other certificates in original, with one self-attested copy, when you report to the college.'
  ],
  rounds: [
    { id: 'up-r1', title: 'Round 1', when: '13 to 20 July', tasks: ['Fill and lock your choices (13 to 16 July).', 'Check your allotment (18 July).', 'Pay the seat confirmation fee and pick freeze or float (18 to 20 July).'] },
    { id: 'up-r2', title: 'Round 2', when: '21 to 26 July', tasks: ['Change and lock your choices (21 to 22 July).', 'Check your allotment (24 July).', 'Pay, pick freeze or float, or withdraw (25 to 26 July).'] },
    { id: 'up-r3', title: 'Round 3', when: '27 July to 1 August', tasks: ['Lock your final choices (27 to 28 July).', 'Check your allotment (30 July).', 'Pay, pick freeze or float, or withdraw (31 July to 1 August).'] },
    { id: 'up-r4', title: 'Round 4', when: '3 to 7 August', tasks: ['Check your allotment, which is frozen automatically (3 August).', 'Pay and report to the college, or withdraw (4 to 7 August).', 'Say whether you want a branch change inside your college (4 to 7 August).'] },
    { id: 'up-s1', title: 'Special round 1', when: '9 to 15 August', tasks: ['Register and pay (9 to 10 August).', 'Get documents verified and fill choices (9 to 12 August).', 'Check your allotment (13 August).', 'Report to the college (14 to 15 August).'] }
  ].map((round) => ({ ...round, tasks: round.tasks.map((text, i) => ({ id: `${round.id}-${i}`, text })) }))
};

module.exports = { UP };
