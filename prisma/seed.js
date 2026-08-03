const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding database...');

  // Clear existing data
  await prisma.comment.deleteMany();
  await prisma.upvote.deleteMany();
  await prisma.complaint.deleteMany();
  await prisma.ward.deleteMany();
  await prisma.user.deleteMany();

  const hashedPassword = await bcrypt.hash('password123', 10);

  // Create admin
  const admin = await prisma.user.create({
    data: {
      name: 'Admin User',
      email: 'admin@civiceye.com',
      password: hashedPassword,
      phone: '+919999900000',
      ward: 'Central Bangalore',
      age: 35,
      role: 'admin',
    },
  });
  console.log('Created admin:', admin.email);

  // Create wards and officers
  const wardData = [
    { name: 'North Bangalore', minLat: 13.02, maxLat: 13.08, minLng: 77.55, maxLng: 77.62 },
    { name: 'South Bangalore', minLat: 12.90, maxLat: 12.96, minLng: 77.55, maxLng: 77.62 },
    { name: 'East Bangalore', minLat: 12.96, maxLat: 13.02, minLng: 77.62, maxLng: 77.70 },
    { name: 'West Bangalore', minLat: 12.96, maxLat: 13.02, minLng: 77.50, maxLng: 77.57 },
    { name: 'Central Bangalore', minLat: 12.96, maxLat: 13.02, minLng: 77.57, maxLng: 77.62 },
  ];

  for (let i = 0; i < wardData.length; i++) {
    const officer = await prisma.user.create({
      data: {
        name: `Officer ${wardData[i].name.split(' ')[0]}`,
        email: `officer${i + 1}@civiceye.com`,
        password: hashedPassword,
        phone: `+91999990000${i + 1}`,
        ward: wardData[i].name,
        age: 30 + i,
        role: 'officer',
      },
    });

    await prisma.ward.create({
      data: {
        ...wardData[i],
        officerId: officer.id,
      },
    });
    console.log(`Created ward: ${wardData[i].name} with officer: ${officer.email}`);
  }

  // Create 1 citizen user
  await prisma.user.create({
    data: {
      name: 'Rahul Kumar',
      email: 'citizen@example.com',
      password: hashedPassword,
      phone: '+918888800001',
      ward: 'Central Bangalore',
      age: 25,
      role: 'citizen',
    },
  });
  console.log('Created citizen: citizen@example.com');

  console.log('\nSeeding complete!');
  console.log('\nLogin credentials (password for all: password123):');
  console.log('  Admin:    admin@civiceye.com');
  console.log('  Officers: officer1@civiceye.com through officer5@civiceye.com');
  console.log('  Citizen:  citizen@example.com');
}

main()
  .catch((e) => {
    console.error('Seed error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
