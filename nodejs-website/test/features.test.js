const test = require('node:test');
const assert = require('node:assert');
const crypto = require('../src/security/crypto');
const limiter = require('../src/security/limiter');
const { clean, toGroups } = require('../src/services/profile');
const { cleanMessage } = require('../src/controllers/contactController');
const { keyFor, dateText } = require('../src/my-autofill-extension/filler');

test('Aadhaar encryption round trips, masks and reads old plain values', () => {
  process.env.DATA_KEY = 'test-key';
  const stored = crypto.encrypt('123456789012');
  assert.doesNotMatch(stored, /123456789012/);
  assert.equal(crypto.decrypt(stored), '123456789012');
  assert.equal(crypto.decrypt('999988887777'), '999988887777');
  assert.equal(crypto.maskAadhaar('123456789012'), 'XXXX XXXX 9012');
});

test('profile validation and display rows', () => {
  const body = { dateOfBirth: '2008-05-04', gender: 'Female', category: 'General', state: 'Delhi', pincode: '110001', school10: 's', year10: '2024', school12: 's', year12: '2026', jeeMainPercentile: '90', jeeMainRank: '10', otherExams: 'None', name: 'A', age: '18', mobileNumber: '1', emailId: 'a@b.test', address: 'x', area: 'y', city: 'z', fathersName: 'f', mothersName: 'm', fatherMobileNumber: '1', motherMobileNumber: '1', fatherEmail: 'f@b.test', motherEmail: 'm@b.test', boardOfEducation: 'CBSE', subject1: 'Maths', subject2: 'Physics', subject3: 'Chemistry', subject4: 'English', secondaryPercentage: '90', seniorSecondaryPercentage: '91', adharNumber: '1234 5678 9012' };
  const { values } = clean(body);
  assert.equal(values.adharNumber, '123456789012');
  assert.match(clean({ ...body, adharNumber: '12' }).error, /12 digits/);
  assert.match(clean({ ...body, secondaryPercentage: '120' }).error, /range/);
  assert.match(clean({ ...body, name: { $ne: '' } }).error, /required/);
  assert.match(clean({ ...body, gender: '' }).error, /Gender: required/);
  assert.match(clean({ ...body, subject4: '' }).error, /Subject 4: required/);
  assert.equal(values.subject7, '');
  assert.match(clean({ ...body, boardOfEducation: 'My Board' }).error, /from the list/);
  assert.equal(clean({ ...body, dateOfBirth: '', dateOfBirthDay: '4', dateOfBirthMonth: '5', dateOfBirthYear: '2008' }).values.dateOfBirth, '2008-05-04');
  assert.match(clean({ ...body, dateOfBirth: '', dateOfBirthDay: '31', dateOfBirthMonth: '2', dateOfBirthYear: '2008' }).error, /does not exist/);
  const rows = toGroups(values).flatMap((group) => group.rows);
  assert.equal(rows.find((row) => row.label === 'Class 12 %').copy, '91');
  assert.equal(rows.find((row) => row.private).shown, 'XXXX XXXX 9012');
});

test('limiter blocks after the limit and forgets after the window', () => {
  const limit = limiter(2, 1000);
  limit.hit('a', 0);
  limit.hit('a', 0);
  assert.equal(limit.blocked('a', 500), true);
  assert.equal(limit.blocked('a', 1500), false);
});

test('form fields are matched to the right detail', () => {
  const cases = {
    "Candidate's Name": 'name', 'Full Name': 'name', studentName: 'name', "Father's Name": 'fathersName', 'Mother Mobile No.': 'motherMobileNumber',
    "Father's Occupation": null, 'Guardian email': null, 'School Name': null, Username: null, 'E-mail ID': 'emailId', 'Mobile Number': 'mobileNumber',
    'Date of Birth': 'dateOfBirth', 'Class 12 Percentage': 'seniorSecondaryPercentage', 'Class 10 Percentage': 'secondaryPercentage',
    'Year of passing Class XII': 'year12', 'Class 10 School': 'school10', 'Aadhar Card No': 'adharNumber', 'Permanent Address': 'fullAddress', 'Address Line 1': 'address', 'address-line2': 'area', City: 'city', 'Exam City Preference': null, 'Subject 3': 'subject3',
    'PIN Code': 'pincode', State: 'state', Category: 'category', 'Course Category': null, 'JEE Main Percentile': 'jeeMainPercentile', Board: 'boardOfEducation'
  };
  for (const [label, key] of Object.entries(cases)) assert.equal(keyFor([label]), key, label);
});

test('the extension zip lists every file', () => {
  const zip = require('../src/services/zip');
  const out = zip([{ name: 'a/x.txt', data: Buffer.from('hello') }]);
  assert.equal(out.readUInt32LE(0), 0x04034b50);
  assert.equal(out.readUInt16LE(out.length - 12), 1);
});

test('contact messages are checked before they are saved', () => {
  const body = { name: ' Asha ', email: 'asha@b.test', message: 'Hello' };
  assert.deepEqual(cleanMessage(body).values, { name: 'Asha', email: 'asha@b.test', message: 'Hello' });
  assert.match(cleanMessage({ ...body, email: 'asha' }).error, /valid email/);
  assert.match(cleanMessage({ ...body, message: { $ne: '' } }).error, /Fill in/);
  assert.match(cleanMessage({ ...body, message: 'x'.repeat(2001) }).error, /2000/);
  assert.match(cleanMessage(undefined).error, /Fill in/);
});

test('the date of birth follows the format the form asks for', () => {
  assert.equal(dateText('2008-05-04', ['Date of Birth']), '04/05/2008');
  assert.equal(dateText('2008-05-04', ['DOB (DD-MM-YYYY)', null]), '04-05-2008');
  assert.equal(dateText('2008-05-04', ['DOB', 'mm/dd/yyyy']), '05/04/2008');
  assert.equal(dateText('2008-05-04', ['yyyy-mm-dd']), '2008-05-04');
});
