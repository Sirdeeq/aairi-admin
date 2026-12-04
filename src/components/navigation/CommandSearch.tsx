import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search } from 'lucide-react';
import { flattenNav } from '@/config/navigation';
import { useAuthStore } from '@/stores/authStore';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';

export function CommandSearch() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const navigate = useNavigate();
  const hasPermission = useAuthStore((state) => state.hasPermission);

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setOpen(true);
      }
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const results = useMemo(() => {
    const term = query.trim().toLowerCase();
    return flattenNav().filter((item) => {
      if (item.permission && !hasPermission(item.permission)) return false;
      if (!term) return true;
      return item.label.toLowerCase().includes(term);
    });
  }, [hasPermission, query]);

  return (
    <>
      <Button
        type="button"
        variant="outline"
        className="hidden h-9 w-64 justify-between text-fg-secondary md:inline-flex"
        onClick={() => setOpen(true)}
      >
        <span className="inline-flex items-center gap-2">
          <Search className="h-3.5 w-3.5" />
          Search
        </span>
        <kbd className="rounded border border-border px-1.5 text-[10px]">Ctrl K</kbd>
      </Button>
      <Button type="button" variant="ghost" size="icon" className="md:hidden" onClick={() => setOpen(true)} aria-label="Search">
        <Search className="h-4 w-4" />
      </Button>
      <Dialog
        open={open}
        onOpenChange={(next) => {
          setOpen(next);
          if (!next) setQuery('');
        }}
      >
        <DialogContent title="Jump to a workspace">
          <Input
            autoFocus
            placeholder="Applications, invoices, users…"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
          <ul className="mt-3 max-h-64 overflow-y-auto">
            {results.map((item) => (
              <li key={item.href}>
                <button
                  type="button"
                  className="flex w-full items-center gap-2 rounded-md px-2 py-2 text-left text-sm hover:bg-hover"
                  onClick={() => {
                    navigate(item.href);
                    setOpen(false);
                    setQuery('');
                  }}
                >
                  <item.icon className="h-4 w-4 text-fg-secondary" />
                  {item.label}
                </button>
              </li>
            ))}
            {results.length === 0 && <li className="px-2 py-6 text-center text-sm text-fg-secondary">No matching workspaces.</li>}
          </ul>
        </DialogContent>
      </Dialog>
    </>
  );
}
