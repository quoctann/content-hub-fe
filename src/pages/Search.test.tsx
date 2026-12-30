import * as service from '@/services/content.service';
import { useSearchHistoryStore } from '@/stores/search-history.store';
import { renderApp } from '@/test/render';
import type { ContentItem, SearchPage } from '@/types/content';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, expect, it, vi } from 'vitest';
import Search from './Search';

const item = (id: string): ContentItem => ({
  id,
  type: 'text',
  title: `title ${id}`,
  content: 'body',
  createdAt: new Date(0),
  updatedAt: new Date(0),
});

beforeEach(() => useSearchHistoryStore.getState().clearSearches());

it('tells a failed search apart from no results, and retries', async () => {
  const search = vi.spyOn(service, 'searchContent').mockRejectedValue(new Error('500'));
  renderApp(<Search />, '/search?q=cat');
  const retry = await screen.findByRole('button', { name: 'thử lại' });
  expect(screen.queryByText('ko tìm thấy gì')).not.toBeInTheDocument();
  expect(useSearchHistoryStore.getState().recentSearches).toHaveLength(0);

  search.mockResolvedValue({ items: [], total: 0 });
  await userEvent.click(retry);
  expect(await screen.findByText('ko tìm thấy gì')).toBeInTheDocument();
  expect(useSearchHistoryStore.getState().recentSearches[0].query).toBe('cat');
});

it('loads the next page from the cursor and drops repeated items', async () => {
  const search = vi
    .spyOn(service, 'searchContent')
    .mockResolvedValueOnce({ items: [item('1'), item('2')], total: 3, nextCursor: '2' })
    .mockResolvedValueOnce({ items: [item('2'), item('3')], total: 3 });
  renderApp(<Search />, '/search?type=text');
  await userEvent.click(await screen.findByRole('button', { name: 'tải thêm' }));

  expect(await screen.findByText('title 3')).toBeInTheDocument();
  expect(screen.getAllByText('title 2')).toHaveLength(1);
  expect(search.mock.calls[0][0]).toMatchObject({ type: 'text' });
  expect(search.mock.calls[1][1]).toMatchObject({ cursor: '2' });
});

it('ignores a slow result for an earlier query', async () => {
  let finishFirst: (page: SearchPage) => void = () => {};
  vi.spyOn(service, 'searchContent').mockImplementation(({ keyword }) =>
    keyword === 'old'
      ? new Promise((resolve) => (finishFirst = resolve))
      : Promise.resolve({ items: [item('new')], total: 1 }),
  );
  renderApp(<Search />, '/search?q=old');
  const input = screen.getByRole('textbox');
  await userEvent.clear(input);
  await userEvent.type(input, 'new{Enter}');
  expect(await screen.findByText('title new')).toBeInTheDocument();

  finishFirst({ items: [item('old')], total: 1 });
  await waitFor(() => expect(screen.queryByText('title old')).not.toBeInTheDocument());
});
