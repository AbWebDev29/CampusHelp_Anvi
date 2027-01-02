// Every profile field, in one list used by the form, the workspace, apply mode and the extension.
// All are compulsory unless marked optional; each group is saved on its own.
const f = (name, label, extra = {}) => ({ name, label, type: 'text', ...extra });

const STATES = ['Andaman and Nicobar Islands', 'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chandigarh', 'Chhattisgarh', 'Dadra and Nagar Haveli and Daman and Diu', 'Delhi', 'Goa', 'Gujarat', 'Haryana', 'Himachal Pradesh', 'Jammu and Kashmir', 'Jharkhand', 'Karnataka', 'Kerala', 'Ladakh', 'Lakshadweep', 'Madhya Pradesh', 'Maharashtra', 'Manipur', 'Meghalaya', 'Mizoram', 'Nagaland', 'Odisha', 'Puducherry', 'Punjab', 'Rajasthan', 'Sikkim', 'Tamil Nadu', 'Telangana', 'Tripura', 'Uttar Pradesh', 'Uttarakhand', 'West Bengal'];
// One list serves both classes, so each state's secondary and higher secondary boards share an entry.
const BOARDS = ['CBSE', 'ICSE / ISC (CISCE)', 'NIOS', 'Andhra Pradesh State Board', 'Assam State Board', 'Bihar State Board (BSEB)', 'Chhattisgarh State Board (CGBSE)', 'Delhi State Board (DBSE)', 'Goa State Board (GBSHSE)', 'Gujarat State Board (GSHSEB)', 'Haryana State Board (BSEH)', 'Himachal Pradesh State Board (HPBOSE)', 'Jammu and Kashmir State Board (JKBOSE)', 'Jharkhand State Board (JAC)', 'Karnataka State Board (KSEAB)', 'Kerala State Board', 'Madhya Pradesh State Board (MPBSE)', 'Maharashtra State Board (MSBSHSE)', 'Manipur State Board', 'Meghalaya State Board (MBOSE)', 'Mizoram State Board (MBSE)', 'Nagaland State Board (NBSE)', 'Odisha State Board', 'Punjab State Board (PSEB)', 'Rajasthan State Board (RBSE)', 'Tamil Nadu State Board', 'Telangana State Board', 'Tripura State Board (TBSE)', 'Uttar Pradesh State Board (UPMSP)', 'Uttarakhand State Board (UBSE)', 'West Bengal State Board', 'International Board', 'Other recognised board'];
// Four subjects are compulsory, three more are optional.
const SUBJECTS = Array.from({ length: 7 }, (_, i) => f(`subject${i + 1}`, `Subject ${i + 1}`, { optional: i >= 4 }));
const YEARS = Array.from({ length: 16 }, (_, i) => String(new Date().getFullYear() + 1 - i));
const year = { options: YEARS };
const percent = { type: 'number', min: 0, max: 100, step: '0.01' };

const GROUPS = [
  { id: 'student', title: 'Student', fields: [
    f('name', 'Name'),
    f('dateOfBirth', 'Date of birth', { type: 'date' }),
    f('age', 'Age', { type: 'number', min: 10, max: 100 }),
    f('gender', 'Gender', { options: ['Female', 'Male', 'Other'] }),
    f('category', 'Category', { options: ['General', 'EWS', 'OBC-NCL', 'SC', 'ST'] }),
    f('mobileNumber', 'Mobile number', { type: 'tel' }),
    f('emailId', 'Email ID', { type: 'email' }),
    f('adharNumber', 'Aadhaar number', { inputmode: 'numeric' }),
    f('address', 'House and street'),
    f('area', 'Area or locality'),
    f('city', 'City'),
    f('state', 'State or union territory', { options: STATES }),
    f('pincode', 'PIN code', { inputmode: 'numeric' })
  ] },
  { id: 'parents', title: 'Parents', fields: [
    f('fathersName', "Father's name"),
    f('mothersName', "Mother's name"),
    f('fatherMobileNumber', 'Father mobile number', { type: 'tel' }),
    f('motherMobileNumber', 'Mother mobile number', { type: 'tel' }),
    f('fatherEmail', 'Father email', { type: 'email' }),
    f('motherEmail', 'Mother email', { type: 'email' })
  ] },
  { id: 'academics', title: 'Academics', fields: [
    f('boardOfEducation', 'Board of education', { options: BOARDS }),
    ...SUBJECTS,
    f('school10', 'Class 10 school'),
    f('year10', 'Class 10 passing year', year),
    f('secondaryPercentage', 'Class 10 %', percent),
    f('school12', 'Class 12 school'),
    f('year12', 'Class 12 passing year', year),
    f('seniorSecondaryPercentage', 'Class 12 %', percent),
    f('jeeMainPercentile', 'JEE Main percentile', { ...percent, step: '0.0000001' }),
    f('jeeMainRank', 'JEE Main rank', { type: 'number', min: 1 }),
    f('state12', 'State where you first sat Class 12', { options: STATES, optional: true, hint: 'Decides your home state for NIT seats.' }),
    f('jeeMainCategoryRank', 'JEE Main category rank', { type: 'number', min: 1, optional: true }),
    f('jeeAdvancedRank', 'JEE Advanced rank', { type: 'number', min: 1, optional: true }),
    f('jeeAdvancedCategoryRank', 'JEE Advanced category rank', { type: 'number', min: 1, optional: true }),
    f('otherExams', 'Other entrance exam scores', { hint: 'Write None if you have no other scores.' })
  ] }
];

const FIELDS = GROUPS.flatMap((group) => group.fields);

const DOCUMENTS = [
  { kind: 'photo', label: 'Passport photo' },
  { kind: 'signature', label: 'Signature' },
  { kind: 'marksheet10', label: 'Class 10 marksheet' },
  { kind: 'marksheet12', label: 'Class 12 marksheet' }
];

module.exports = { GROUPS, FIELDS, DOCUMENTS, STATES };
