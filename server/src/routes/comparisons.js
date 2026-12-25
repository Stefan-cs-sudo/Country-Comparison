import { Router } from 'express';
import { comparisonSchema, validate } from '../middleware/validation.js';

export function comparisonsRouter(prisma) {
  const router = Router();
  router.get('/', async (_req, res) => {
    const comparison = await prisma.comparison.findUnique({ where: { id: 1 } });
    res.json({ codes: comparison?.codes ?? [] });
  });
  router.put('/', validate(comparisonSchema), async (req, res) => {
    const { codes } = req.body;
    await prisma.comparison.upsert({
      where: { id: 1 },
      create: { id: 1, codes },
      update: { codes },
    });
    res.json({ codes });
  });
  return router;
}
