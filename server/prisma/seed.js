import { prisma } from '../src/lib/prisma.js';

try {
  await prisma.comparison.upsert({
    where: { id: 1 },
    create: { id: 1, codes: [] },
    update: {},
  });
  console.log('Database initialized.');
} finally {
  await prisma.$disconnect();
}
