import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router';
import {
  Box,
  Button,
  Card,
  CardContent,
  Grid,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { EmptyState } from '../components/StatusFeedback';
import { useAppState } from '../context/ComparisonContext';
import { formatPopulationCompact } from '../utils/formatters';

const MAX_NOTE_LENGTH = 120;

export function ShortlistPage() {
  const navigate = useNavigate();
  const { countries, shortlist, toggleShortlist, updateShortlistNote, noteSaveStatus, dispatchComparison } =
    useAppState();
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});

  function handleSaveNote(e: FormEvent<HTMLFormElement>, code: string, currentNote: string) {
    e.preventDefault();
    const text = (drafts[code] ?? currentNote).trim();
    if (text.length > MAX_NOTE_LENGTH) {
      setErrors((prev) => ({
        ...prev,
        [code]: `Note must be ${MAX_NOTE_LENGTH} characters or fewer.`,
      }));
      return;
    }
    updateShortlistNote(code, text);
    setDrafts((prev) => ({ ...prev, [code]: text }));
    setErrors((prev) => {
      const next = { ...prev };
      delete next[code];
      return next;
    });
  }

  function handleCompareShortlist() {
    const topThree = shortlist.slice(0, 3).map((item) => item.code);
    dispatchComparison({ type: 'SET_ALL', codes: topThree });
    navigate(`/compare?codes=${topThree.join(',')}`);
  }

  if (shortlist.length === 0) {
    return (
      <EmptyState
        title="Your shortlist is empty"
        description="Star countries in the Explorer to save them for later comparison."
        actionLabel="Explore Countries"
        onAction={() => navigate('/')}
      />
    );
  }

  return (
    <Box>
      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        spacing={2}
        sx={{ mb: 3, justifyContent: 'space-between', alignItems: { sm: 'center' } }}
      >
        <Box>
          <Typography variant="h4" component="h1">
            Saved Shortlist
          </Typography>
          <Typography color="text.secondary">
            Stored in your local database. Add notes to remember why you shortlisted each country.
          </Typography>
        </Box>

        {shortlist.length >= 2 && (
          <Button variant="contained" color="secondary" onClick={handleCompareShortlist}>
            Compare Top {Math.min(shortlist.length, 3)}
          </Button>
        )}
      </Stack>

      <Grid container spacing={3}>
        {shortlist.map((entry) => {
          const country = countries.find((c) => c.code === entry.code);
          const draft = drafts[entry.code] ?? entry.note;
          const error = errors[entry.code];
          const noteStatus = noteSaveStatus[entry.code];
          const status = noteStatus?.note === draft ? noteStatus.status : undefined;
          const helperText = error ?? (status === 'saving' ? 'Saving note...'
            : status === 'saved' ? 'Note saved.'
              : status === 'error' ? 'Note not saved. Retry above.'
                : `${draft.length}/${MAX_NOTE_LENGTH} characters`);

          return (
            <Grid key={entry.code} size={{ xs: 12, md: 6 }}>
              <Card>
                <CardContent>
                  <Stack
                    direction="row"
                    sx={{ justifyContent: 'space-between', alignItems: 'center' }}
                  >
                    <Typography
                      variant="h6"
                      component={Link}
                      to={`/country/${entry.code}`}
                      sx={{ color: 'text.primary', textDecoration: 'none' }}
                    >
                      {country ? country.commonName : entry.code}
                    </Typography>
                    <Button
                      size="small"
                      color="error"
                      onClick={() => toggleShortlist(entry.code)}
                    >
                      Remove
                    </Button>
                  </Stack>

                  {country && (
                    <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                      {country.region} • Pop. {formatPopulationCompact(country.population)}
                    </Typography>
                  )}

                  <Box
                    component="form"
                    onSubmit={(e) => handleSaveNote(e, entry.code, entry.note)}
                  >
                    <Stack direction="row" spacing={1} sx={{ alignItems: 'flex-start' }}>
                      <TextField
                        fullWidth
                        size="small"
                        label="Personal note"
                        value={draft}
                        onChange={(e) =>
                          setDrafts((prev) => ({ ...prev, [entry.code]: e.target.value }))
                        }
                        error={Boolean(error) || status === 'error'}
                        helperText={helperText}
                        slotProps={{ formHelperText: { 'aria-live': 'polite' } }}
                      />
                      <Button type="submit" variant="outlined">
                        Save
                      </Button>
                    </Stack>
                  </Box>
                </CardContent>
              </Card>
            </Grid>
          );
        })}
      </Grid>
    </Box>
  );
}