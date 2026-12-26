import { z } from 'zod';

export const countryCode = z.string().regex(/^[A-Za-z]{2,3}$/)
  .transform((value) => value.toUpperCase());

export const savedCreateSchema = z.object({
  code: countryCode,
  note: z.string().max(120).default(''),
}).strict();

export const savedUpdateSchema = z.object({
  note: z.string().max(120),
}).strict();

export const comparisonSchema = z.object({
  name: z.string().trim().min(1).max(120),
  codes: z.array(countryCode).min(2).max(3),
}).strict().superRefine(({ codes }, ctx) => {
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
