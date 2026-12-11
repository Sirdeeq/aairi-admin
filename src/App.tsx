import { useEffect } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter } from 'react-router-dom';
import { AppRoutes } from '@/routes/AppRoutes';
import { fetchMe, refreshSession } from '@/services/auth/authService';
import { useAuthStore } from '@/stores/authStore';
import { initTheme } from '@/features/theme/useThemeStore';
import { ApiClientError } from '@/services/api/client';
import { TooltipProvider } from '@/components/ui/tooltip';
import { Toaster } from '@/components/feedback/toaster';
import { ServerReadinessProvider } from '@/context/ServerReadinessContext';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: false,
      refetchOnWindowFocus: false,
    },
  },
});

export function App() {
  const setUser = useAuthStore((state) => state.setUser);
  const setReady = useAuthStore((state) => state.setReady);

  useEffect(() => {
    initTheme();
    let cancelled = false;
    async function bootstrap() {
      try {
        const me = await fetchMe();
        if (!cancelled) setUser(me.user);
      } catch (err) {
        if (err instanceof ApiClientError && err.status === 401) {
          try {
            const refreshed = await refreshSession();
            if (!cancelled) setUser(refreshed.user);
          } catch {
            if (!cancelled) setUser(null);
          }
        } else if (!cancelled) {
          setUser(null);
        }
      } finally {
        if (!cancelled) setReady(true);
      }
    }
    void bootstrap();
    return () => {
      cancelled = true;
    };
  }, [setReady, setUser]);

  return (
    <QueryClientProvider client={queryClient}>
      <ServerReadinessProvider>
        <TooltipProvider>
          <BrowserRouter>
            <AppRoutes />
          </BrowserRouter>
          <Toaster />
        </TooltipProvider>
      </ServerReadinessProvider>
    </QueryClientProvider>
  );
}
