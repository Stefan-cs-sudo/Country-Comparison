import { z } from 'zod';

const code = z.string().regex(/^[A-Za-z]{2,3}$/).transform((value) => value.toUpperCase());

export const savedSchema = z.object({
  entries: z.array(z.object({
    code,
    note: z.string().max(120),
    savedAt: z.iso.datetime({ offset: true }),
  })).max(300),
}).superRefine(({ entries }, ctx) => {
  if (new Set(entries.map((entry) => entry.code)).size !== entries.length) {
    ctx.addIssue({ code: 'custom', message: 'Country codes must be unique.' });
  }
});

export const comparisonSchema = z.object({
  codes: z.array(code).max(3),
}).superRefine(({ codes }, ctx) => {
  if (new Set(codes).size !== codes.length) {
    ctx.addIssue({ code: 'custom', message: 'Country codes must be unique.' });
  }
});

export function validate(schema) {
  return (req, res, next) => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      return res.status(400).json({ error: result.error.issues[0]?.message ?? 'Invalid request.' });
    }
    req.body = result.data;
    next();
  };
}
