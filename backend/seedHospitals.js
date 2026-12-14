const dns = require('dns');
dns.setServers(['8.8.8.8', '1.1.1.1']);

const dotenv = require('dotenv');
const mongoose = require('mongoose');
const Hospital = require('./models/Hospital');

dotenv.config();

const HOSPITALS = [
  { name: 'City General Hospital', code: 'CGH-01', address: 'Metro Health District', status: 'active' },
  { name: 'St. Jude Medical Center', code: 'SJMC-02', address: 'Westside Campus', status: 'active' },
  { name: 'Apollo Care Hospital', code: 'ACH-03', address: 'Central Avenue', status: 'active' },
  { name: 'Fortis Memorial Research Institute', code: 'FMRI-04', address: 'Sector 44 Health Hub', status: 'active' },
  { name: 'Max Super Specialty Hospital', code: 'MSSH-05', address: 'Saket Medical Enclave', status: 'active' },
  { name: 'Lilavati Hospital & Research Centre', code: 'LHRC-06', address: 'Bandra West', status: 'active' },
  { name: 'Kokilaben Dhirubhai Ambani Hospital', code: 'KDAH-07', address: 'Four Bungalows, Andheri', status: 'active' },
  { name: 'Manipal Comprehensive Care', code: 'MCC-08', address: 'Old Airport Road', status: 'active' },
  { name: 'Medanta The Medicity', code: 'MTM-09', address: 'CH Baktawar Singh Road', status: 'active' },
  { name: 'Narayana Health City', code: 'NHC-10', address: 'Hosur Road Medical Park', status: 'active' },
];

async function seedHospitals() {
  if (!process.env.MONGODB_URI) {
    throw new Error('MONGODB_URI must be configured in backend/.env');
  }

  await mongoose.connect(process.env.MONGODB_URI);
  console.log('Connected to MongoDB');

  for (const h of HOSPITALS) {
    const existing = await Hospital.findOne({ code: h.code });
    if (existing) {
      console.log(`Already exists: ${h.name} (${h.code})`);
      continue;
    }
    await Hospital.create(h);
    console.log(`Created: ${h.name} (${h.code})`);
  }

  await mongoose.disconnect();
  console.log('Hospital seeding complete.');
}

seedHospitals().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
