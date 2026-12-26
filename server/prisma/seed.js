import { prisma } from '../src/lib/prisma.js';

try {
  await prisma.$connect();
  console.log('Database connection successful. No seed data is required.');
} finally {
  await prisma.$disconnect();
}
