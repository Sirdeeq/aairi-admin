import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AuthLayout } from '@/layouts/AuthLayout';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { activateAccount } from '@/services/auth/authService';
import { ApiClientError } from '@/services/api/client';

export function ActivatePage() {
  const [params] = useSearchParams();
  const token = params.get('token') || '';
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    try {
      await activateAccount(token, password);
      setDone(true);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Unable to activate account.');
    }
  }

  return (
    <AuthLayout>
      <Card>
        <h1 className="font-display text-xl font-semibold">Activate administrator account</h1>
        <p className="mt-1 text-sm text-fg-secondary">Choose a password of at least 12 characters.</p>
        {done ? (
          <p className="mt-4 text-sm">
            Account activated. <Link className="text-primary" to="/login">Sign in</Link>
          </p>
        ) : (
          <form className="mt-6 space-y-4" onSubmit={onSubmit}>
            {error && <p className="text-sm text-error">{error}</p>}
            <div>
              <Label htmlFor="password">Create password</Label>
              <Input id="password" type="password" minLength={12} value={password} onChange={(e) => setPassword(e.target.value)} required />
            </div>
            <Button type="submit" className="w-full">
              Activate
            </Button>
          </form>
        )}
      </Card>
    </AuthLayout>
  );
}
