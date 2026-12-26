import { Router } from 'express';
import { countryCode, savedCreateSchema, savedUpdateSchema, validate } from '../middleware/validation.js';

export function savedRouter(prisma) {
  const router = Router();
  router.get('/', async (_req, res) => {
    const entries = await prisma.savedCountry.findMany({
      orderBy: [{ position: 'asc' }, { savedAt: 'asc' }, { code: 'asc' }],
      select: { code: true, note: true, savedAt: true },
    });
    res.json({ entries });
  });
  router.post('/', validate(savedCreateSchema), async (req, res) => {
    const last = await prisma.savedCountry.aggregate({ _max: { position: true } });
    const entry = await prisma.savedCountry.create({
      data: { ...req.body, position: (last._max.position ?? -1) + 1 },
      select: { code: true, note: true, savedAt: true },
    });
    res.status(201).json({ entry });
  });
  router.put('/:code', validate(savedUpdateSchema), async (req, res) => {
    const code = countryCode.safeParse(req.params.code);
    if (!code.success) return res.status(400).json({ error: 'Invalid country code.' });
    const last = await prisma.savedCountry.aggregate({ _max: { position: true } });
    const entry = await prisma.savedCountry.upsert({
      where: { code: code.data },
      create: { code: code.data, note: req.body.note, position: (last._max.position ?? -1) + 1 },
      update: { note: req.body.note },
      select: { code: true, note: true, savedAt: true },
    });
    res.json({ entry });
  });
  router.patch('/:code', validate(savedUpdateSchema), async (req, res) => {
    const code = countryCode.safeParse(req.params.code);
    if (!code.success) return res.status(400).json({ error: 'Invalid country code.' });
    const result = await prisma.savedCountry.updateMany({
      where: { code: code.data }, data: req.body,
    });
    if (!result.count) return res.status(404).json({ error: 'Saved country not found.' });
    const entry = await prisma.savedCountry.findUnique({
      where: { code: code.data }, select: { code: true, note: true, savedAt: true },
    });
    res.json({ entry });
  });
  router.delete('/:code', async (req, res) => {
    const code = countryCode.safeParse(req.params.code);
    if (!code.success) return res.status(400).json({ error: 'Invalid country code.' });
    const result = await prisma.savedCountry.deleteMany({ where: { code: code.data } });
    if (!result.count) return res.status(404).json({ error: 'Saved country not found.' });
    res.status(204).end();
  });
  return router;
}
