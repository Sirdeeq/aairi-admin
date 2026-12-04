import type { ReactNode } from 'react';
import { AairiLogo } from '@/components/shared/aairi-logo';
import { ThemeToggle } from '@/components/shared/theme-toggle';

export function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="grid min-h-screen bg-bg lg:grid-cols-2">
      <aside className="relative hidden overflow-hidden lg:block">
        <img
          src="/images/auth-panel.jpg"
          alt="African agricultural landscape"
          className="h-full w-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/40 to-black/20" />
        <div className="absolute inset-0 flex flex-col justify-between p-10 text-white">
          <AairiLogo className="h-10 max-w-[11rem]" />
          <div>
            <p className="font-display text-3xl font-semibold leading-tight">
              Programme administration for African agribusiness investment-readiness.
            </p>
            <p className="mt-3 max-w-md text-sm text-white/80">
              Invite-only access. Sessions are secured with HttpOnly cookies and role-based permissions.
            </p>
          </div>
        </div>
      </aside>
      <div className="flex flex-col">
        <div className="flex items-center justify-between px-6 py-4 lg:justify-end">
          <div className="lg:hidden">
            <AairiLogo />
          </div>
          <ThemeToggle />
        </div>
        <div className="flex flex-1 items-center justify-center px-4 pb-16">
          <div className="w-full max-w-md">{children}</div>
        </div>
      </div>
    </div>
  );
}
