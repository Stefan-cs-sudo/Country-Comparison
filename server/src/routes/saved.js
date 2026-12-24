import { Router } from 'express';
import { savedSchema, validate } from '../middleware/validation.js';

export function savedRouter(prisma) {
  const router = Router();
  router.get('/', async (_req, res) => {
    const entries = await prisma.savedCountry.findMany({
      orderBy: { position: 'asc' },
      select: { code: true, note: true, savedAt: true },
    });
    res.json({ entries });
  });
  router.put('/', validate(savedSchema), async (req, res) => {
    const entries = req.body.entries.map((entry, position) => ({
      ...entry, savedAt: new Date(entry.savedAt), position,
    }));
    await prisma.$transaction(async (tx) => {
      await tx.savedCountry.deleteMany();
      if (entries.length) await tx.savedCountry.createMany({ data: entries });
    });
    res.json({ entries: req.body.entries });
  });
  return router;
}
