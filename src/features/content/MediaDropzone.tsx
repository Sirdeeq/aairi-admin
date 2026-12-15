import { useRef, useState } from 'react';
import { ImagePlus, Loader2, Replace, Trash2, Upload } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

export function MediaDropzone({
  previewUrl,
  previewKind = 'image',
  uploading,
  accept = 'image/jpeg,image/png,image/webp,image/gif',
  title = 'Cover image',
  hint = 'JPEG, PNG, WebP or GIF. Drag a file here or browse.',
  browseLabel = 'Browse files',
  multiple = false,
  fileName,
  onFile,
  onFiles,
  onClear,
}: {
  previewUrl?: string | null;
  previewKind?: 'image' | 'video' | 'file';
  uploading?: boolean;
  accept?: string;
  title?: string;
  hint?: string;
  browseLabel?: string;
  multiple?: boolean;
  fileName?: string | null;
  onFile?: (file: File) => void;
  onFiles?: (files: File[]) => void;
  onClear?: () => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragOver, setDragOver] = useState(false);

  function takeFiles(list?: FileList | File[] | null) {
    if (!list || uploading) return;
    const files = Array.from(list);
    if (!files.length) return;
    if (onFiles) onFiles(files);
    else if (onFile) onFile(files[0]);
  }

  return (
    <div>
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        multiple={multiple}
        className="sr-only"
        onChange={(event) => {
          takeFiles(event.target.files);
          event.target.value = '';
        }}
      />
      {previewUrl || fileName ? (
        <div className="overflow-hidden rounded-lg border border-border bg-hover/30">
          <div className="relative aspect-video">
            {previewKind === 'video' && previewUrl ? (
              <video src={previewUrl} className="h-full w-full object-cover" controls />
            ) : previewKind === 'image' && previewUrl ? (
              <img src={previewUrl} alt="" className="h-full w-full object-cover" />
            ) : (
              <div className="flex h-full w-full items-center justify-center px-4 text-center text-sm text-fg-secondary">
                {fileName || 'File attached'}
              </div>
            )}
            {uploading ? (
              <div className="absolute inset-0 flex items-center justify-center bg-bg/70">
                <Loader2 className="h-6 w-6 animate-spin text-primary" />
              </div>
            ) : null}
          </div>
          <div className="flex gap-2 p-2">
            <Button type="button" size="sm" variant="outline" className="flex-1" onClick={() => inputRef.current?.click()} disabled={uploading}>
              <Replace className="h-3.5 w-3.5" />
              Replace
            </Button>
            {onClear ? (
              <Button type="button" size="sm" variant="ghost" onClick={onClear} disabled={uploading} aria-label="Remove image">
                <Trash2 className="h-3.5 w-3.5" />
              </Button>
            ) : null}
          </div>
        </div>
      ) : (
        <button
          type="button"
          disabled={uploading}
          onClick={() => inputRef.current?.click()}
          onDragOver={(event) => {
            event.preventDefault();
            setDragOver(true);
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={(event) => {
            event.preventDefault();
            setDragOver(false);
            takeFiles(event.dataTransfer.files);
          }}
          className={cn(
            'flex w-full flex-col items-center justify-center rounded-lg border-2 border-dashed px-4 py-8 text-center transition-colors',
            dragOver ? 'border-primary bg-selected' : 'border-border bg-hover/30 hover:border-primary/60 hover:bg-hover',
          )}
        >
          {uploading ? (
            <Loader2 className="h-7 w-7 animate-spin text-primary" />
          ) : (
            <span className="flex h-11 w-11 items-center justify-center rounded-full bg-selected text-primary">
              <ImagePlus className="h-5 w-5" />
            </span>
          )}
          <p className="mt-3 text-sm font-medium">{uploading ? 'Uploading…' : title}</p>
          <p className="mt-1 max-w-[16rem] text-xs leading-relaxed text-fg-secondary">{hint}</p>
          <span className="mt-3 inline-flex items-center gap-1.5 rounded-md bg-surface px-3 py-1.5 text-xs font-semibold text-primary">
            <Upload className="h-3.5 w-3.5" />
            {browseLabel}
          </span>
        </button>
      )}
    </div>
  );
}
