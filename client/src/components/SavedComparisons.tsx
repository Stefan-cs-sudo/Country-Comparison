import { useEffect, useState, type FormEvent } from 'react';
import { Alert, Box, Button, Paper, Stack, TextField, Typography } from '@mui/material';

interface SavedComparison {
  id: number;
  name: string;
  codes: string[];
}

interface Props {
  selectedCodes: string[];
  onOpen: (codes: string[]) => void;
}

async function request(path: string, options?: RequestInit): Promise<Response> {
  const response = await fetch(path, options);
  if (!response.ok) {
    const body: { error?: string } = await response.json();
    throw new Error(body.error ?? `Server returned HTTP ${response.status}`);
  }
  return response;
}

export function SavedComparisons({ selectedCodes, onOpen }: Props) {
  const [comparisons, setComparisons] = useState<SavedComparison[]>([]);
  const [name, setName] = useState('');
  const [openedId, setOpenedId] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [listLoaded, setListLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    request('/api/comparisons', { signal: controller.signal })
      .then(async (response) => {
        const { comparisons: sets }: { comparisons: SavedComparison[] } = await response.json();
        if (controller.signal.aborted) return;
        if (!Array.isArray(sets)) throw new Error('Invalid comparison list returned by server.');
        setComparisons(sets);
        setListLoaded(true);
        setLoading(false);
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        setError(err instanceof Error ? err.message : 'Unable to load comparisons.');
        setLoading(false);
      });
    return () => controller.abort();
    // oxlint-disable-next-line react/exhaustive-effect-dependencies -- retry reloads the list.
  }, [attempt]);

  async function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      const response = await request(
        openedId === null ? '/api/comparisons' : `/api/comparisons/${openedId}`,
        {
          method: openedId === null ? 'POST' : 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name: name.trim(), codes: selectedCodes }),
        },
      );
      const { comparison }: { comparison: SavedComparison } = await response.json();
      setComparisons((current) => openedId === null
        ? [...current, comparison]
        : current.map((item) => item.id === comparison.id ? comparison : item));
      setOpenedId(comparison.id);
      setName(comparison.name);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save comparison.');
    } finally {
      setBusy(false);
    }
  }

  async function remove(id: number) {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      await request(`/api/comparisons/${id}`, { method: 'DELETE' });
      setComparisons((current) => current.filter((item) => item.id !== id));
      if (openedId === id) { setOpenedId(null); setName(''); }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to delete comparison.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <Paper sx={{ p: 2, mb: 3 }}>
      <Typography variant="h6" component="h2">Saved comparisons</Typography>
      {error && <Alert severity="error" sx={{ my: 1 }}>{error}</Alert>}
      {!loading && !listLoaded && error && (
        <Button onClick={() => { setError(null); setLoading(true); setAttempt((value) => value + 1); }}>
          Retry loading comparisons
        </Button>
      )}
      {loading && <Typography>Loading saved comparisons...</Typography>}
      <Box component="form" onSubmit={(event) => void save(event)} sx={{ my: 2 }}>
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1}>
          <TextField
            label="Comparison name"
            value={name}
            onChange={(event) => setName(event.target.value)}
            slotProps={{ htmlInput: { maxLength: 120 } }}
            size="small"
            required
            fullWidth
          />
          <Button type="submit" variant="contained"
            disabled={busy || !listLoaded || !name.trim() || selectedCodes.length < 2}>
            {openedId === null ? 'Save comparison' : 'Update comparison'}
          </Button>
          {openedId !== null && (
            <Button onClick={() => { setOpenedId(null); setName(''); }} disabled={busy}>
              Save as new
            </Button>
          )}
        </Stack>
        <Typography variant="caption">
          {!name.trim() ? 'Enter a comparison name. ' : ''}
          {selectedCodes.length < 2 ? 'Select two or three countries before saving.' : ''}
        </Typography>
      </Box>
      {comparisons.map((comparison) => (
        <Stack key={comparison.id} direction={{ xs: 'column', sm: 'row' }} spacing={1}
          sx={{ alignItems: { sm: 'center' }, mb: 1 }}>
          <Typography sx={{ flex: 1 }}>
            {comparison.name} ({comparison.codes.join(', ') || 'empty'})
          </Typography>
          <Button disabled={busy} onClick={() => {
            setOpenedId(comparison.id);
            setName(comparison.name);
            onOpen(comparison.codes);
          }}>Open</Button>
          <Button color="error" disabled={busy} onClick={() => void remove(comparison.id)}>
            Delete
          </Button>
        </Stack>
      ))}
    </Paper>
  );
}
