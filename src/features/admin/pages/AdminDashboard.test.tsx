import * as service from '@/services/admin.service';
import { renderApp } from '@/test/render';
import type { AdminContent, AdminListResponse } from '@/types/admin';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { toast } from 'sonner';
import { beforeEach, expect, it, vi } from 'vitest';
import AdminDashboard from './AdminDashboard';

/** An in-memory backend holding rows named "item 1", "item 2", ... */
let rows: AdminContent[];

function row(id: number): AdminContent {
  return {
    id,
    title: `item ${id}`,
    text_data: 'body',
    ocr_text: null,
    caption: null,
    link: null,
    type: 'text',
    is_hidden: false,
    rank: 0,
    created_at: null,
    updated_at: null,
  };
}

function listPage(matches: AdminContent[], page: number, pageSize: number): AdminListResponse {
  return {
    items: matches.slice((page - 1) * pageSize, page * pageSize),
    pagination: {
      total_count: matches.length,
      page,
      page_size: pageSize,
      total_pages: Math.max(1, Math.ceil(matches.length / pageSize)),
    },
  };
}

beforeEach(() => {
  rows = Array.from({ length: 11 }, (_, i) => row(i + 1));
  vi.spyOn(service, 'adminListContent').mockImplementation(
    async ({ q } = {}, page = 1, pageSize = 10) =>
      listPage(
        rows.filter((r) => r.title?.includes(q ?? '')),
        page,
        pageSize,
      ),
  );
});

const rowOf = async (title: string) =>
  within((await screen.findByText(title)).closest('tr') as HTMLElement);

it('steps back when the last item of the last page is deleted', async () => {
  vi.spyOn(service, 'adminDeleteContent').mockImplementation(async (id) => {
    rows = rows.filter((r) => r.id !== id);
  });
  renderApp(<AdminDashboard />);
  await screen.findByText('item 1');
  await userEvent.click(screen.getByRole('button', { name: 'Next →' }));
  await userEvent.click((await rowOf('item 11')).getByRole('button', { name: 'Delete' }));
  await userEvent.click(screen.getByRole('button', { name: 'Yes, delete' }));

  expect(await screen.findByText('item 1')).toBeInTheDocument();
  expect(screen.getByLabelText('Page number')).toHaveValue(1);
  expect(screen.getByText('/ 1')).toBeInTheDocument();
  expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
});

it('shows the newest search even if an older one answers last', async () => {
  let answerOld = () => {};
  vi.mocked(service.adminListContent).mockImplementation(({ q } = {}) => {
    if (q !== 'a') return Promise.resolve(listPage([{ ...row(1), title: `for ${q}` }], 1, 10));
    return new Promise((resolve) => {
      answerOld = () => resolve(listPage([{ ...row(2), title: 'stale' }], 1, 10));
    });
  });
  renderApp(<AdminDashboard />);
  const search = screen.getByLabelText('Search content');
  await userEvent.type(search, 'a');
  await waitFor(() => expect(service.adminListContent).toHaveBeenCalledTimes(2));
  await userEvent.type(search, 'b');
  expect(await screen.findByText('for ab')).toBeInTheDocument();

  answerOld();
  await new Promise((resolve) => setTimeout(resolve, 20));
  expect(screen.getByText('for ab')).toBeInTheDocument();
  expect(screen.queryByText('stale')).not.toBeInTheDocument();
});

it('reports how many of a selection could not be hidden and keeps it selected', async () => {
  const toastError = vi.spyOn(toast, 'error');
  vi.spyOn(service, 'adminToggleHide').mockImplementation(async (id, hidden) => {
    if (id === 2) throw new Error('failed');
    rows = rows.map((r) => (r.id === id ? { ...r, is_hidden: hidden } : r));
    return rows[id - 1];
  });
  renderApp(<AdminDashboard />);
  await userEvent.click((await rowOf('item 1')).getByRole('checkbox'));
  await userEvent.click((await rowOf('item 2')).getByRole('checkbox'));
  await userEvent.click(screen.getByRole('button', { name: 'Bulk Hide' }));

  await waitFor(() =>
    expect(toastError).toHaveBeenCalledWith('1 of 2 items could not be updated.'),
  );
  expect(await (await rowOf('item 1')).findByText('Hidden')).toBeInTheDocument();
  expect(screen.getByText('2 rows selected')).toBeInTheDocument();
});

it('saves only the changed field, then opens the next item', async () => {
  const update = vi.spyOn(service, 'adminUpdateContent').mockImplementation(async (id, payload) => {
    rows = rows.map((r) => (r.id === id ? { ...r, ...payload } : r));
    return rows[id - 1];
  });
  renderApp(<AdminDashboard />);
  await userEvent.click((await rowOf('item 1')).getByRole('button', { name: 'Edit' }));
  const title = screen.getByLabelText('Title');
  await userEvent.clear(title);
  await userEvent.type(title, 'renamed');
  await userEvent.click(screen.getByRole('button', { name: 'Save & Next' }));

  expect(await screen.findByText('Review content #2')).toBeInTheDocument();
  expect(update).toHaveBeenCalledExactlyOnceWith(1, { title: 'renamed' });
  expect(await screen.findByText('renamed')).toBeInTheDocument();
});

it('offers a retry when the list cannot be loaded', async () => {
  vi.mocked(service.adminListContent).mockRejectedValueOnce(new Error('offline'));
  renderApp(<AdminDashboard />);
  await userEvent.click(await screen.findByRole('button', { name: 'Try again' }));
  expect(await screen.findByText('item 1')).toBeInTheDocument();
});
