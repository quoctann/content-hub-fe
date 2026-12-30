import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { signOut } from '@/lib/admin-session';
import { useThemeStore } from '@/stores/theme.store';
import { useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';

export function DashboardHeader() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { theme, toggleTheme } = useThemeStore();

  async function handleLogout() {
    try {
      await signOut();
      queryClient.removeQueries({ queryKey: ['admin'] });
      navigate('/admin/login', { replace: true });
    } catch {
      toast.error('Could not log out. You are still signed in, please try again.');
    }
  }

  return (
    <header className="sticky top-0 z-50 border-b border-border bg-card flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between px-4 py-3 sm:px-6 sm:py-4">
      <span className="font-semibold text-lg text-foreground">Admin Portal</span>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button id="admin-dash-menu-btn" variant="outline" size="sm">
            Menu ▾
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-48">
          <DropdownMenuItem>Manage content</DropdownMenuItem>
          <DropdownMenuItem onClick={toggleTheme}>
            Theme ({theme === 'dark' ? 'Dark' : 'Light'})
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            onClick={handleLogout}
            className="text-destructive focus:bg-destructive/10 focus:text-destructive"
          >
            Log out
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </header>
  );
}
