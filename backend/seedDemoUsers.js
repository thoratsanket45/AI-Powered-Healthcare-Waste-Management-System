const dns = require('dns');
dns.setServers(['8.8.8.8', '1.1.1.1']);

const dotenv = require('dotenv');
const mongoose = require('mongoose');
const User = require('./models/User');
const Hospital = require('./models/Hospital');

dotenv.config();

const DEMO_USERS = [
  {
    email: 'superadmin@demo.com',
    password: 'demo1234',
    firstName: 'Vikram',
    lastName: 'Rao',
    userType: 'super_admin',
    department: 'Global Governance',
  },
  {
    email: 'hospitaladmin@demo.com',
    password: 'demo1234',
    firstName: 'Ananya',
    lastName: 'Nair',
    userType: 'hospital_admin',
    department: 'Administration',
    hospitalName: 'City General Hospital',
  },
  {
    email: 'medical@demo.com',
    password: 'demo1234',
    firstName: 'Priya',
    lastName: 'Sharma',
    userType: 'medical_staff',
    department: 'ICU',
    hospitalName: 'City General Hospital',
  },
  {
    email: 'supervisor@demo.com',
    password: 'demo1234',
    firstName: 'Rohan',
    lastName: 'Desai',
    userType: 'disposal_supervisor',
    department: 'Waste Operations',
  },
  {
    email: 'disposal@demo.com',
    password: 'demo1234',
    firstName: 'Arjun',
    lastName: 'Mehta',
    userType: 'disposal_staff',
    department: 'Waste Management',
  },
];

async function seed() {
  if (!process.env.MONGODB_URI) {
    throw new Error('MONGODB_URI must be configured in backend/.env');
  }

  await mongoose.connect(process.env.MONGODB_URI);
  console.log('Connected to MongoDB');

  let hospital = await Hospital.findOne({ code: 'CGH-01' });
  if (!hospital) {
    hospital = await Hospital.create({
      name: 'City General Hospital',
      code: 'CGH-01',
      address: 'Metro Health District',
      status: 'active',
    });
    console.log('Created default hospital:', hospital.name);
  }

  for (const account of DEMO_USERS) {
    const existing = await User.findOne({ email: account.email });
    if (existing) {
      console.log(`Already exists: ${account.email} (${account.userType})`);
      continue;
    }

    await User.create({
      ...account,
      ...(account.hospitalName ? { hospitalId: hospital._id } : {}),
    });
    console.log(`Created: ${account.email} (${account.userType})`);
  }

  await mongoose.disconnect();
  console.log('Seeding complete.');
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
