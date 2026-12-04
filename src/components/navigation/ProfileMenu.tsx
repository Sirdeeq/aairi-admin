import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { LogOut, Settings, Shield, UserRound } from 'lucide-react';
import { useAuthStore } from '@/stores/authStore';
import { logout } from '@/services/auth/authService';
import { Avatar } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Sheet, SheetContent } from '@/components/ui/sheet';
import { ThemeToggle } from '@/components/shared/theme-toggle';

export function ProfileMenu() {
  const user = useAuthStore((state) => state.user);
  const setUser = useAuthStore((state) => state.setUser);
  const navigate = useNavigate();
  const [profileOpen, setProfileOpen] = useState(false);
  const [securityOpen, setSecurityOpen] = useState(false);

  async function onLogout() {
    try {
      await logout();
    } finally {
      setUser(null);
      window.location.assign('/login');
    }
  }

  if (!user) return null;

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" className="h-9 gap-2 px-1.5">
            <Avatar name={user.fullName} />
            <span className="hidden max-w-[10rem] truncate text-left text-xs sm:block">
              <span className="block font-medium text-fg">{user.fullName}</span>
              <span className="block text-fg-secondary">{user.roles[0]?.name ?? 'Administrator'}</span>
            </span>
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuLabel>{user.email}</DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuItem onSelect={() => setProfileOpen(true)}>
            <UserRound className="h-4 w-4" />
            My profile
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => navigate('/settings')}>
            <Settings className="h-4 w-4" />
            Account settings
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => setSecurityOpen(true)}>
            <Shield className="h-4 w-4" />
            Security
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <div className="px-2 py-2">
            <p className="mb-2 text-[10px] font-semibold uppercase tracking-wide text-fg-secondary">Preferences</p>
            <ThemeToggle />
          </div>
          <DropdownMenuSeparator />
          <DropdownMenuItem onSelect={() => void onLogout()}>
            <LogOut className="h-4 w-4" />
            Sign out
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <Sheet open={profileOpen} onOpenChange={setProfileOpen}>
        <SheetContent title="My profile">
          <dl className="space-y-3 text-sm">
            <div>
              <dt className="text-fg-secondary">Name</dt>
              <dd className="font-medium">{user.fullName}</dd>
            </div>
            <div>
              <dt className="text-fg-secondary">Email</dt>
              <dd className="font-medium">{user.email}</dd>
            </div>
            <div>
              <dt className="text-fg-secondary">Roles</dt>
              <dd className="font-medium">{user.roles.map((role) => role.name).join(', ') || '—'}</dd>
            </div>
            <div>
              <dt className="text-fg-secondary">Status</dt>
              <dd className="font-medium capitalize">{user.status}</dd>
            </div>
          </dl>
        </SheetContent>
      </Sheet>

      <Sheet open={securityOpen} onOpenChange={setSecurityOpen}>
        <SheetContent title="Security">
          <p className="text-sm text-fg-secondary">
            Password changes use the invite-only reset flow. Session cookies are HttpOnly. Multi-factor authentication is
            not enabled yet.
          </p>
          <Button className="mt-4" variant="outline" onClick={() => navigate('/forgot-password')}>
            Request password reset
          </Button>
        </SheetContent>
      </Sheet>
    </>
  );
}
