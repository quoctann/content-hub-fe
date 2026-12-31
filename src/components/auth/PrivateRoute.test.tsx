import { useAuthStore } from '@/stores/auth.store';
import { httpError } from '@/test/http';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import axios from 'axios';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, expect, it, vi } from 'vitest';
import { PrivateRoute } from './PrivateRoute';

const renewed = { data: { csrf_token: 'new', expires_in: 60 } };

function renderRoute() {
  render(
    <MemoryRouter initialEntries={['/admin']}>
      <Routes>
        <Route path="/admin/login" element={<p>login page</p>} />
        <Route
          path="/admin"
          element={
            <PrivateRoute>
              <p>dashboard</p>
            </PrivateRoute>
          }
        />
      </Routes>
    </MemoryRouter>,
  );
}

beforeEach(() => useAuthStore.getState().setAuth('old', -1));

it('sends visitors without a session to login', () => {
  useAuthStore.getState().logout();
  renderRoute();
  expect(screen.getByText('login page')).toBeInTheDocument();
});

it('does not refresh a valid session', () => {
  useAuthStore.getState().setAuth('csrf', 60);
  const post = vi.spyOn(axios, 'post');
  renderRoute();
  expect(screen.getByText('dashboard')).toBeInTheDocument();
  expect(post).not.toHaveBeenCalled();
});

it('refreshes an expired session instead of logging out', async () => {
  vi.spyOn(axios, 'post').mockResolvedValue(renewed);
  renderRoute();
  expect(await screen.findByText('dashboard')).toBeInTheDocument();
});

it('goes to login when the refresh token is rejected', async () => {
  vi.spyOn(axios, 'post').mockRejectedValue(httpError(401));
  renderRoute();
  expect(await screen.findByText('login page')).toBeInTheDocument();
});

it('offers a retry when the server is unreachable', async () => {
  const post = vi.spyOn(axios, 'post').mockRejectedValue(new Error('offline'));
  renderRoute();
  const retry = await screen.findByRole('button', { name: 'Try again' });
  expect(useAuthStore.getState().isAuthenticated).toBe(true);

  post.mockResolvedValue(renewed);
  await userEvent.click(retry);
  expect(await screen.findByText('dashboard')).toBeInTheDocument();
});
