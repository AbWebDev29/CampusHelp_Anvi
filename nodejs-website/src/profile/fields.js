// Every profile field, in one list used by the form, the workspace, apply mode and the extension.
const f = (name, label, extra = {}) => ({ name, label, type: 'text', required: false, ...extra });
const required = (name, label, extra = {}) => f(name, label, { required: true, ...extra });

const STATES = ['Andaman and Nicobar Islands', 'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chandigarh', 'Chhattisgarh', 'Dadra and Nagar Haveli and Daman and Diu', 'Delhi', 'Goa', 'Gujarat', 'Haryana', 'Himachal Pradesh', 'Jammu and Kashmir', 'Jharkhand', 'Karnataka', 'Kerala', 'Ladakh', 'Lakshadweep', 'Madhya Pradesh', 'Maharashtra', 'Manipur', 'Meghalaya', 'Mizoram', 'Nagaland', 'Odisha', 'Puducherry', 'Punjab', 'Rajasthan', 'Sikkim', 'Tamil Nadu', 'Telangana', 'Tripura', 'Uttar Pradesh', 'Uttarakhand', 'West Bengal'];
const year = { type: 'number', min: 1990, max: 2035 };
const percent = { type: 'number', min: 0, max: 100, step: '0.01' };

const GROUPS = [
  { title: 'Student', fields: [
    required('name', 'Name'),
    f('dateOfBirth', 'Date of birth', { type: 'date' }),
    required('age', 'Age', { type: 'number', min: 10, max: 100 }),
    f('gender', 'Gender', { options: ['Female', 'Male', 'Other'] }),
    f('category', 'Category', { options: ['General', 'EWS', 'OBC-NCL', 'SC', 'ST'] }),
    required('mobileNumber', 'Mobile number', { type: 'tel' }),
    required('emailId', 'Email ID', { type: 'email' }),
    f('adharNumber', 'Aadhaar number', { inputmode: 'numeric' }),
    required('address', 'Address'),
    f('state', 'State or union territory', { options: STATES }),
    f('pincode', 'PIN code', { inputmode: 'numeric' })
  ] },
  { title: 'Parents', fields: [
    required('fathersName', "Father's name"),
    required('mothersName', "Mother's name"),
    required('fatherMobileNumber', 'Father mobile number', { type: 'tel' }),
    required('motherMobileNumber', 'Mother mobile number', { type: 'tel' }),
    required('fatherEmail', 'Father email', { type: 'email' }),
    required('motherEmail', 'Mother email', { type: 'email' })
  ] },
  { title: 'Academics', fields: [
    required('boardOfEducation', 'Board of education'),
    required('subjects', 'Subjects (comma separated)'),
    f('school10', 'Class 10 school'),
    f('year10', 'Class 10 passing year', year),
    required('secondaryPercentage', 'Class 10 %', percent),
    f('school12', 'Class 12 school'),
    f('year12', 'Class 12 passing year', year),
    required('seniorSecondaryPercentage', 'Class 12 %', percent),
    f('jeeMainPercentile', 'JEE Main percentile', { ...percent, step: '0.0000001' }),
    f('jeeMainRank', 'JEE Main rank', { type: 'number', min: 1 }),
    f('otherExams', 'Other entrance exam scores')
  ] }
];

const FIELDS = GROUPS.flatMap((group) => group.fields);

const DOCUMENTS = [
  { kind: 'photo', label: 'Passport photo' },
  { kind: 'signature', label: 'Signature' },
  { kind: 'marksheet10', label: 'Class 10 marksheet' },
  { kind: 'marksheet12', label: 'Class 12 marksheet' }
];

module.exports = { GROUPS, FIELDS, DOCUMENTS };
