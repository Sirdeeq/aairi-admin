import { useState } from 'react';
import { Navigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Image } from 'lucide-react';
import { listMedia, uploadMedia } from '@/features/content/api';
import { MediaDropzone } from '@/features/content/MediaDropzone';
import { PageHeader } from '@/components/shared/page-header';
import { Input } from '@/components/ui/input';
import { EmptyState } from '@/components/feedback/empty-state';
import { ErrorState } from '@/components/feedback/error-state';
import { toast } from '@/stores/toastStore';
import { getApiBaseUrl } from '@/services/api/client';
import { useAuthStore } from '@/stores/authStore';

export function MediaLibraryPage({ embedded = false }: { embedded?: boolean }) {
  const queryClient = useQueryClient();
  const canRead = useAuthStore((s) => s.hasPermission('media.read'));
  const canUpload = useAuthStore((s) => s.hasPermission('media.upload'));
  const [search, setSearch] = useState('');
  const query = useQuery({
    queryKey: ['cms-media', search],
    queryFn: () => listMedia({ search, pageSize: 48 }),
    enabled: canRead,
  });

  const upload = useMutation({
    mutationFn: (file: File) => uploadMedia(file, { altText: file.name }),
    onSuccess: () => {
      toast({ tone: 'success', title: 'File uploaded' });
      void queryClient.invalidateQueries({ queryKey: ['cms-media'] });
    },
    onError: (err) => toast({ tone: 'error', title: err instanceof Error ? err.message : 'Upload failed' }),
  });

  const items = query.data?.items ?? [];
  if (!canRead) return <Navigate to="/access-denied" replace />;

  return (
    <div className="space-y-6">
      {!embedded ? (
        <PageHeader
          title="Media library"
          description="Images and files stored for published newsroom items. Private payment files are not listed here."
        />
      ) : null}
      {canUpload ? (
        <div className="max-w-xl">
          <MediaDropzone
            uploading={upload.isPending}
            title="Upload to the library"
            hint="Drop an image, PDF or short video here, or browse from your computer."
            accept="image/jpeg,image/png,image/webp,image/gif,application/pdf,video/mp4,video/webm"
            onFile={(file) => upload.mutate(file)}
          />
        </div>
      ) : null}
      <Input placeholder="Search filename or alt text" value={search} onChange={(e) => setSearch(e.target.value)} className="max-w-xs" />
      {query.isError && <ErrorState description="Unable to load the media library." onRetry={() => void query.refetch()} />}
      {!query.isLoading && items.length === 0 && (
        <EmptyState icon={Image} title="No files yet" description="Upload an image or document to attach it to an article." />
      )}
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {items.map((asset) => (
          <li key={asset.id} className="overflow-hidden rounded-md border border-border bg-surface">
            {asset.mimeType.startsWith('image/') ? (
              <img src={`${getApiBaseUrl()}/cms-assets/${asset.id}`} alt={asset.altText || ''} className="h-36 w-full object-cover" />
            ) : (
              <div className="flex h-36 items-center justify-center bg-hover text-sm text-fg-secondary">{asset.mimeType}</div>
            )}
            <div className="p-3">
              <p className="truncate text-sm font-medium">{asset.originalFilename}</p>
              <p className="text-xs text-fg-secondary">{asset.visibility}</p>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
