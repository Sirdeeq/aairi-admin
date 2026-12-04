import { useState } from 'react';
import { Link } from 'react-router-dom';
import { AuthLayout } from '@/layouts/AuthLayout';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { forgotPassword } from '@/services/auth/authService';

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState<string | null>(null);
  const [devToken, setDevToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setLoading(true);
    try {
      const result = await forgotPassword(email);
      setMessage(result.message);
      setDevToken(result.resetToken ?? null);
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthLayout>
      <Card>
        <h1 className="font-display text-xl font-semibold">Reset password</h1>
        <p className="mt-1 text-sm text-fg-secondary">Enter the administrator email. Email delivery is not live yet, so a development token may be returned.</p>
        <form className="mt-6 space-y-4" onSubmit={onSubmit}>
          <div>
            <Label htmlFor="email">Email</Label>
            <Input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          </div>
          <Button type="submit" className="w-full" disabled={loading}>
            Send reset instructions
          </Button>
        </form>
        {message && <p className="mt-4 text-sm text-muted">{message}</p>}
        {devToken && (
          <p className="mt-2 break-all text-xs text-warning">
            Development token: <Link to={`/reset-password?token=${devToken}`}>{devToken}</Link>
          </p>
        )}
        <Link className="mt-4 inline-block text-sm text-primary" to="/login">
          Back to sign in
        </Link>
      </Card>
    </AuthLayout>
  );
}
