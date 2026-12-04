import { Link } from 'react-router-dom';
import { AuthLayout } from '@/layouts/AuthLayout';
import { Card } from '@/components/ui/card';

export function SessionExpiredPage() {
  return (
    <AuthLayout>
      <Card>
        <h1 className="font-display text-xl font-semibold">Session expired</h1>
        <p className="mt-2 text-sm text-fg-secondary">Sign in again to continue administering the programme.</p>
        <Link className="mt-4 inline-block text-sm text-primary" to="/login">
          Return to sign in
        </Link>
      </Card>
    </AuthLayout>
  );
}
