import * as service from '@/services/content.service';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, expect, it, vi } from 'vitest';
import Search from './Search';

const empty = { items: [], total: 0, page: 1, pageSize: 10, hasMore: false };

beforeEach(() => {
  vi.spyOn(console, 'error').mockImplementation(() => {});
});

function renderSearch() {
  render(
    <MemoryRouter initialEntries={['/search?q=cat']}>
      <Search />
    </MemoryRouter>,
  );
}

it('tells a failed search apart from no results, and retries', async () => {
  const search = vi.spyOn(service, 'searchContent').mockRejectedValue(new Error('500'));
  renderSearch();
  const retry = await screen.findByRole('button', { name: 'thử lại' });
  expect(screen.queryByText('ko tìm thấy gì')).not.toBeInTheDocument();

  search.mockResolvedValue(empty);
  await userEvent.click(retry);
  expect(await screen.findByText('ko tìm thấy gì')).toBeInTheDocument();
});
