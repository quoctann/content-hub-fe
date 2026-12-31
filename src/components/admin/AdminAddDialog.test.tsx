import { httpError } from '@/test/http';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';
import AdminAddDialog from './AdminAddDialog';

it.each([
  ['the validation message', httpError(400, { error: 'link must be http' }), 'link must be http'],
  ['a generic message', new Error('offline'), 'Unable to add content. Please try again.'],
])('shows %s and keeps the input when adding fails', async (_, error, message) => {
  const onAdd = vi.fn().mockRejectedValue(error);
  render(
    <AdminAddDialog onAdd={onAdd} onClose={vi.fn()} onBulkCompleted={vi.fn()} saving={false} />,
  );
  await userEvent.type(screen.getByPlaceholderText('Content title'), 'my title');
  await userEvent.click(screen.getByRole('button', { name: 'Add' }));

  expect(await screen.findByRole('alert')).toHaveTextContent(message);
  expect(screen.getByPlaceholderText('Content title')).toHaveValue('my title');
});
