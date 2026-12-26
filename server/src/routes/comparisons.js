import { Router } from 'express';
import { comparisonSchema, validate } from '../middleware/validation.js';

const include = { members: { orderBy: { position: 'asc' } } };
const present = (set) => ({
  id: set.id, name: set.name, codes: set.members.map((member) => member.code),
});
const idFrom = (value) => {
  if (!/^[1-9]\d*$/.test(value)) return null;
  const id = Number(value);
  return Number.isSafeInteger(id) && id <= 2147483647 ? id : null;
};
const members = (codes) => codes.map((code, position) => ({ code, position }));

export function comparisonsRouter(prisma) {
  const router = Router();
  router.get('/', async (_req, res) => {
    const sets = await prisma.comparisonSet.findMany({ include, orderBy: { id: 'asc' } });
    res.json({ comparisons: sets.map(present) });
  });
  router.get('/:id', async (req, res) => {
    const id = idFrom(req.params.id);
    if (id === null) return res.status(400).json({ error: 'Invalid comparison ID.' });
    const set = await prisma.comparisonSet.findUnique({ where: { id }, include });
    if (!set) return res.status(404).json({ error: 'Comparison not found.' });
    res.json({ comparison: present(set) });
  });
  router.post('/', validate(comparisonSchema), async (req, res) => {
    const set = await prisma.comparisonSet.create({
      data: { name: req.body.name, members: { create: members(req.body.codes) } }, include,
    });
    res.status(201).json({ comparison: present(set) });
  });
  router.put('/:id', validate(comparisonSchema), async (req, res) => {
    const id = idFrom(req.params.id);
    if (id === null) return res.status(400).json({ error: 'Invalid comparison ID.' });
    const set = await prisma.$transaction(async (tx) => {
      await tx.comparisonSet.update({ where: { id }, data: { name: req.body.name } });
      await tx.comparisonMember.deleteMany({ where: { setId: id } });
      await tx.comparisonMember.createMany({
        data: members(req.body.codes).map((member) => ({ ...member, setId: id })),
      });
      return tx.comparisonSet.findUniqueOrThrow({ where: { id }, include });
    });
    res.json({ comparison: present(set) });
  });
  router.delete('/:id', async (req, res) => {
    const id = idFrom(req.params.id);
    if (id === null) return res.status(400).json({ error: 'Invalid comparison ID.' });
    const result = await prisma.comparisonSet.deleteMany({ where: { id } });
    if (!result.count) return res.status(404).json({ error: 'Comparison not found.' });
    res.status(204).end();
  });
  return router;
}
