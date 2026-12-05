import { describe, expect, it } from 'vitest';
import {
  comparisonReducer,
  initialComparisonState,
  MAX_COMPARE,
} from '../context/ComparisonReducer';

describe('comparisonReducer', () => {
  it('adds unique countries immutably up to MAX_COMPARE', () => {
    let state = comparisonReducer(initialComparisonState, { type: 'ADD', code: 'sen' });
    state = comparisonReducer(state, { type: 'ADD', code: 'fra' });
    state = comparisonReducer(state, { type: 'ADD', code: 'jpn' });

    expect(state.selectedCodes).toEqual(['SEN', 'FRA', 'JPN']);
    expect(state.notice).toBeNull();

    const capped = comparisonReducer(state, { type: 'ADD', code: 'bra' });
    expect(capped.selectedCodes).toHaveLength(MAX_COMPARE);
    expect(capped.notice).toContain(`up to ${MAX_COMPARE}`);
  });

  it('toggles an existing country off', () => {
    const start = { selectedCodes: ['SEN', 'JPN'], notice: null };
    const next = comparisonReducer(start, { type: 'TOGGLE', code: 'SEN' });
    expect(next.selectedCodes).toEqual(['JPN']);
  });
});