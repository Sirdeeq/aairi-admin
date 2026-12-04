import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { Badge } from '@/components/ui/badge';
import { EmptyState } from '@/components/feedback/empty-state';
import { Inbox } from 'lucide-react';
import { isTheme } from './theme-helpers';

describe('design system primitives', () => {
  it('renders a status badge', () => {
    render(<Badge tone="success">Verified</Badge>);
    expect(screen.getByText('Verified')).toBeInTheDocument();
  });

  it('renders an empty state with next action copy', () => {
    render(
      <EmptyState
        icon={Inbox}
        title="No invoices yet"
        description="Issue an invoice after a fee is published."
      />,
    );
    expect(screen.getByText('No invoices yet')).toBeInTheDocument();
  });

  it('accepts only the three approved theme identifiers', () => {
    expect(isTheme('light')).toBe(true);
    expect(isTheme('dark')).toBe(true);
    expect(isTheme('dark-grey')).toBe(true);
    expect(isTheme('midnight')).toBe(false);
  });
});
