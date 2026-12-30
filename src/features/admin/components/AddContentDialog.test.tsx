import * as service from '@/services/admin.service';
import { httpError } from '@/test/http';
import { renderApp } from '@/test/render';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';
import { AddContentDialog } from './AddContentDialog';

function renderDialog() {
  const onClose = vi.fn();
  renderApp(<AddContentDialog onAdded={vi.fn()} onClose={onClose} />);
  return onClose;
}
const add = () => userEvent.click(screen.getByRole('button', { name: 'Add' }));

it.each([
  ['the validation message', httpError(400, { error: 'link must be http' }), 'link must be http'],
  ['a generic message', new Error('offline'), 'Unable to add content. Please try again.'],
])('shows %s and keeps the input when adding fails', async (_, error, message) => {
  vi.spyOn(service, 'adminCreateContent').mockRejectedValue(error);
  const onClose = renderDialog();
  await userEvent.type(screen.getByLabelText('Text Data'), 'my text');
  await add();

  expect(await screen.findByRole('alert')).toHaveTextContent(message);
  expect(screen.getByLabelText('Text Data')).toHaveValue('my text');
  expect(onClose).not.toHaveBeenCalled();
});

it('checks the rules before sending', async () => {
  const create = vi.spyOn(service, 'adminCreateContent');
  renderDialog();
  await userEvent.type(screen.getByLabelText('Image URL'), 'javascript:alert(1)');
  await add();

  expect(screen.getByText('Text content cannot be empty.')).toBeInTheDocument();
  expect(screen.getByText('Enter a valid http or https URL.')).toBeInTheDocument();
  expect(create).not.toHaveBeenCalled();
});
