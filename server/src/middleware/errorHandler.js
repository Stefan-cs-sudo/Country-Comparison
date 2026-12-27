export function errorHandler(err, _req, res, _next) {
  if (err.code === 'P2002') {
    return res.status(409).json({ error: 'This entry already exists.' });
  }
  if (err.code === 'P2025') {
    return res.status(404).json({ error: 'Entry not found.' });
  }
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Invalid JSON body.' });
  }
  if (err.type === 'entity.too.large') {
    return res.status(413).json({ error: 'Request body is too large.' });
  }
  console.error(err);
  const status = Number.isInteger(err.status) && err.status >= 400 && err.status <= 599
    ? err.status
    : 500;
  return res.status(status).json({ error: status === 500 ? 'Internal server error.' : err.message });
}
