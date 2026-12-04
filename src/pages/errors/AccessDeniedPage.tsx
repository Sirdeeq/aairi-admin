import { ShieldOff } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/feedback/empty-state';

export function AccessDeniedPage() {
  return (
    <EmptyState
      icon={ShieldOff}
      title="Access denied"
      description="Your role does not include this workspace."
      action={
        <Button asChild variant="outline">
          <Link to="/">Back to dashboard</Link>
        </Button>
      }
    />
  );
}
