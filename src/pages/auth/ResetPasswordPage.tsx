import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AuthLayout } from '@/layouts/AuthLayout';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { resetPassword } from '@/services/auth/authService';
import { ApiClientError } from '@/services/api/client';

export function ResetPasswordPage() {
  const [params] = useSearchParams();
  const token = params.get('token') || '';
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    try {
      await resetPassword(token, password);
      setDone(true);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Unable to reset password.');
    }
  }

  return (
    <AuthLayout>
      <Card>
        <h1 className="font-display text-xl font-semibold">Choose a new password</h1>
        {done ? (
          <p className="mt-4 text-sm">
            Password updated. <Link className="text-primary" to="/login">Sign in</Link>
          </p>
        ) : (
          <form className="mt-6 space-y-4" onSubmit={onSubmit}>
            {error && <p className="text-sm text-error">{error}</p>}
            <div>
              <Label htmlFor="password">New password</Label>
              <Input id="password" type="password" minLength={12} value={password} onChange={(e) => setPassword(e.target.value)} required />
            </div>
            <Button type="submit" className="w-full">
              Update password
            </Button>
          </form>
        )}
      </Card>
    </AuthLayout>
  );
}
