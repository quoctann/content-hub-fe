import { Button } from '@/components/ui/button';
import { endRejectedSession, refreshSession } from '@/lib/admin-session';
import { isUnauthorized } from '@/lib/api-error';
import { useAuthStore } from '@/stores/auth.store';
import { useEffect, useState, type ReactNode } from 'react';
import { Navigate } from 'react-router-dom';

type SessionStatus = 'ready' | 'refreshing' | 'failed';

/**
 * Lets signed-in admins through. An expired access token is refreshed first.
 * Expiry is only checked on entry: later on the API client refreshes on 401, so
 * an open editor is never unmounted.
 */
export function PrivateRoute({ children }: { children: ReactNode }) {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const [status, setStatus] = useState<SessionStatus>(() =>
    useAuthStore.getState().isTokenExpired() ? 'refreshing' : 'ready',
  );

  useEffect(() => {
    if (!isAuthenticated || status !== 'refreshing') return;
    refreshSession().then(
      () => setStatus('ready'),
      (error) => {
        if (isUnauthorized(error)) endRejectedSession();
        else setStatus('failed');
      },
    );
  }, [isAuthenticated, status]);

  if (!isAuthenticated) return <Navigate to="/admin/login" replace />;
  if (status === 'ready') return children;

  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-background text-muted-foreground">
      {status === 'refreshing' ? (
        <p role="status">Restoring session…</p>
      ) : (
        <>
          <p role="alert">Cannot reach the server to restore your session.</p>
          <Button onClick={() => setStatus('refreshing')}>Try again</Button>
        </>
      )}
    </div>
  );
}
