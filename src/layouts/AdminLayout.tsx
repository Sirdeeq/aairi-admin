import { useEffect, useState, type ReactNode } from 'react';
import { PanelLeft } from 'lucide-react';
import { AairiLogo } from '@/components/shared/aairi-logo';
import { Breadcrumbs } from '@/components/shared/breadcrumbs';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent } from '@/components/ui/sheet';
import { CommandSearch } from '@/components/navigation/CommandSearch';
import { NavList } from '@/components/navigation/NavList';
import { ProfileMenu } from '@/components/navigation/ProfileMenu';
import { SystemStatusIndicator } from '@/components/navigation/SystemStatusIndicator';
import { crumbsForPath } from '@/config/navigation';
import { useLocation } from 'react-router-dom';
import { cn } from '@/lib/utils';

const COLLAPSE_KEY = 'aairi-admin-sidebar-collapsed';

export function AdminLayout({ children }: { children: ReactNode }) {
  const location = useLocation();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    setCollapsed(localStorage.getItem(COLLAPSE_KEY) === 'true');
  }, []);

  function toggleCollapsed() {
    setCollapsed((value) => {
      const next = !value;
      localStorage.setItem(COLLAPSE_KEY, String(next));
      return next;
    });
  }

  return (
    <div className="min-h-screen bg-bg text-fg">
      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-30 hidden flex-col border-r border-border bg-sidebar transition-[width] duration-200 md:flex',
          collapsed ? 'w-[4.5rem]' : 'w-64',
        )}
      >
        <div className={cn('flex h-14 items-center border-b border-border px-3', collapsed ? 'justify-center' : 'gap-2')}>
          <AairiLogo compact={collapsed} />
          {!collapsed && (
            <div className="min-w-0">
              <p className="truncate font-display text-sm font-semibold">AAIRI</p>
              <p className="truncate text-[10px] uppercase tracking-wide text-fg-secondary">Programme admin</p>
            </div>
          )}
        </div>
        <NavList collapsed={collapsed} />
      </aside>

      <div className={cn('min-h-screen transition-[padding] duration-200', collapsed ? 'md:pl-[4.5rem]' : 'md:pl-64')}>
        <header className="sticky top-0 z-20 flex h-14 items-center justify-between gap-3 border-b border-border bg-header/95 px-3 backdrop-blur md:px-5">
          <div className="flex min-w-0 items-center gap-2">
            <Button variant="ghost" size="icon" className="md:hidden" onClick={() => setMobileOpen(true)} aria-label="Open navigation">
              <PanelLeft className="h-4 w-4" />
            </Button>
            <Button variant="ghost" size="icon" className="hidden md:inline-flex" onClick={toggleCollapsed} aria-label="Collapse sidebar">
              <PanelLeft className="h-4 w-4" />
            </Button>
            <Breadcrumbs items={crumbsForPath(location.pathname)} />
          </div>
          <div className="flex items-center gap-2">
            <SystemStatusIndicator />
            <CommandSearch />
            <ProfileMenu />
          </div>
        </header>
        <main className="mx-auto w-full max-w-[1400px] px-4 py-6 md:px-6">{children}</main>
      </div>

      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent title="AAIRI navigation" side="left" className="max-w-72 p-0">
          <div className="flex h-14 items-center gap-2 border-b border-border px-3">
            <AairiLogo />
          </div>
          <NavList collapsed={false} onNavigate={() => setMobileOpen(false)} />
        </SheetContent>
      </Sheet>
    </div>
  );
}
