import { Construction } from 'lucide-react';
import { EmptyState } from '@/components/feedback/empty-state';
import { PageHeader } from '@/components/shared/page-header';

export function ComingSoonPage({ title }: { title: string }) {
  return (
    <div className="space-y-8">
      <PageHeader
        title={title}
        description="This workspace is scheduled for a later development phase."
      />
      <EmptyState
        icon={Construction}
        title={`${title} is not open yet`}
        description="No placeholder records are shown. The module will connect to live MySQL data when it is implemented."
      />
    </div>
  );
}
