const dns = require('dns');
dns.setServers(['8.8.8.8', '1.1.1.1']);

const dotenv = require('dotenv');
const mongoose = require('mongoose');
const Hospital = require('./models/Hospital');
const User = require('./models/User');

dotenv.config();

const STAFF_TEMPLATES = [
  { firstName: 'Aarav', lastName: 'Patel', department: 'ICU', suffix: 'staff1' },
  { firstName: 'Meera', lastName: 'Iyer', department: 'Emergency', suffix: 'staff2' },
];

async function seedHospitalMedicalStaff() {
  if (!process.env.MONGODB_URI) {
    throw new Error('MONGODB_URI must be configured in backend/.env');
  }

  await mongoose.connect(process.env.MONGODB_URI);
  const hospitals = await Hospital.find({ status: 'active' }).sort({ code: 1 });

  const createdAccounts = [];

  for (const hosp of hospitals) {
    const slug = hosp.code.toLowerCase().replace(/[^a-z0-9]/g, '');
    for (const tpl of STAFF_TEMPLATES) {
      const email = `${slug}.${tpl.suffix}@hospital.demo`;
      const password = 'Password@123';

      let user = await User.findOne({ email });
      if (!user) {
        user = await User.create({
          email,
          password,
          firstName: tpl.firstName,
          lastName: tpl.lastName,
          userType: 'medical_staff',
          department: tpl.department,
          hospitalId: hosp._id,
          hospitalName: hosp.name,
        });
      }

      createdAccounts.push({
        hospital: `${hosp.name} (${hosp.code})`,
        department: tpl.department,
        email,
        password,
      });
    }
  }

  console.log('SEEDED_ACCOUNTS_START');
  console.log(JSON.stringify(createdAccounts, null, 2));
  console.log('SEEDED_ACCOUNTS_END');

  await mongoose.disconnect();
}

seedHospitalMedicalStaff().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
