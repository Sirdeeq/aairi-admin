import { Link, useLocation } from 'react-router-dom';
import { NAV_GROUPS } from '@/config/navigation';
import { useAuthStore } from '@/stores/authStore';
import { Tooltip } from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';

export function NavList({ collapsed, onNavigate }: { collapsed: boolean; onNavigate?: () => void }) {
  const hasPermission = useAuthStore((state) => state.hasPermission);
  const location = useLocation();

  return (
    <nav className="flex-1 space-y-6 overflow-y-auto px-2 py-4">
      {NAV_GROUPS.map((group) => {
        const items = group.items.filter((item) => !item.permission || hasPermission(item.permission));
        if (items.length === 0) return null;
        return (
          <div key={group.title}>
            {!collapsed && (
              <p className="mb-2 px-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-fg-secondary">
                {group.title}
              </p>
            )}
            <div className="space-y-0.5">
              {items.map((item) => {
                const Icon = item.icon;
                const [path, hash] = item.href.split('#');
                const active = hash
                  ? location.pathname === (path || '/') && location.hash === `#${hash}`
                  : item.match === 'prefix'
                    ? location.pathname === item.href || location.pathname.startsWith(`${item.href}/`)
                    : location.pathname === item.href && !location.hash;
                const link = (
                  <Link
                    key={item.href}
                    to={item.href}
                    onClick={onNavigate}
                    aria-current={active ? 'page' : undefined}
                    className={cn(
                      'flex items-center gap-3 rounded-md px-2.5 py-2 text-sm transition-colors duration-150',
                      collapsed && 'justify-center px-0',
                      active ? 'bg-selected font-medium text-primary' : 'text-fg-secondary hover:bg-hover hover:text-fg',
                    )}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    {!collapsed && <span>{item.label}</span>}
                  </Link>
                );
                return collapsed ? (
                  <Tooltip key={item.href} content={item.label} side="right">
                    {link}
                  </Tooltip>
                ) : (
                  link
                );
              })}
            </div>
          </div>
        );
      })}
    </nav>
  );
}
