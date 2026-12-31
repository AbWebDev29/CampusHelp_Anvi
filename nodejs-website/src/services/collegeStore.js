// Merges what the updater saved over the figures that ship with the code.
const CollegeData = require('../models/collegeData');
const builtInColleges = require('../public/js/colleges');
const builtInAdmissions = require('../data/admissions.json');

async function read(id) {
  try {
    return await CollegeData.findById(id).lean();
  } catch (err) {
    console.error('Reading saved college data failed:', err.message);
    return null;
  }
}

function mergeColleges(saved) {
  return builtInColleges.map((college) => {
    const nirfId = (college.nirf.match(/(IR-E-[A-Z]-\d+)\.pdf$/) || [])[1];
    const latest = saved && saved.colleges[nirfId];
    const merged = { ...college, rankYear: 2025 };
    if (!latest) {
      // Ranked last year, absent from a newer list: say so rather than showing an old rank as current.
      return saved && saved.year > 2025 && /^\d+$/.test(college.rank)
        ? { ...merged, rank: 'Not in the top 100', score: null, rankYear: saved.year }
        : merged;
    }
    return { ...merged, rank: latest.rank, score: latest.score, rankYear: saved.year };
  });
}

async function getColleges() {
  const saved = await read('nirf');
  return mergeColleges(saved && saved.data);
}

async function getAdmissions() {
  const saved = await read('admissions');
  const latest = (saved && saved.data) || {};
  return builtInAdmissions.map((row) => latest[row.id] || row);
}

module.exports = { getColleges, getAdmissions, mergeColleges, builtInAdmissions };
