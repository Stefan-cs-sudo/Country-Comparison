/* oxlint-disable react/react-in-jsx-scope */
import { useState } from 'react';
import { afterEach, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { SavedComparisons } from '../components/SavedComparisons';

function Harness() {
  const [codes, setCodes] = useState(['JPN', 'FRA']);
  return <>
    <div>Selected: {codes.join(',')}</div>
    <SavedComparisons selectedCodes={codes} onOpen={setCodes} />
  </>;
}

afterEach(() => vi.unstubAllGlobals());

it('creates, opens, updates and deletes a named comparison', async () => {
  const user = userEvent.setup();
  const fetchMock = vi.fn().mockImplementation(async (_path: string, options?: RequestInit) => {
    if (!options?.method) {
      return { ok: true, json: async () => ({ comparisons: [{ id: 1, name: 'Existing', codes: ['USA', 'CAN'] }] }) };
    }
    if (options.method === 'DELETE') return { ok: true, status: 204 };
    const body = JSON.parse(String(options.body));
    return { ok: true, json: async () => ({ comparison: { id: options.method === 'POST' ? 2 : 1, ...body } }) };
  });
  vi.stubGlobal('fetch', fetchMock);
  render(<Harness />);
  expect(await screen.findByText('Existing (USA, CAN)')).toBeInTheDocument();

  await user.type(screen.getByRole('textbox', { name: /comparison name/i }), 'Trip');
  await user.click(screen.getByRole('button', { name: 'Save comparison' }));
  expect(await screen.findByText('Trip (JPN, FRA)')).toBeInTheDocument();
  expect(fetchMock).toHaveBeenCalledWith('/api/comparisons', expect.objectContaining({ method: 'POST' }));

  await user.click(screen.getAllByRole('button', { name: 'Open' })[0]);
  expect(screen.getByText('Selected: USA,CAN')).toBeInTheDocument();
  await user.clear(screen.getByRole('textbox', { name: /comparison name/i }));
  await user.type(screen.getByRole('textbox', { name: /comparison name/i }), 'Updated');
  await user.click(screen.getByRole('button', { name: 'Update comparison' }));
  expect(await screen.findByText('Updated (USA, CAN)')).toBeInTheDocument();
  expect(fetchMock).toHaveBeenCalledWith('/api/comparisons/1', expect.objectContaining({ method: 'PUT' }));

  await user.click(screen.getAllByRole('button', { name: 'Delete' })[0]);
  await waitFor(() => expect(screen.queryByText('Updated (USA, CAN)')).not.toBeInTheDocument());
  expect(fetchMock).toHaveBeenCalledWith('/api/comparisons/1', { method: 'DELETE' });
});
