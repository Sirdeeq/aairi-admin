import { useEffect } from 'react';
import { EditorContent, useEditor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Underline from '@tiptap/extension-underline';
import Link from '@tiptap/extension-link';
import Placeholder from '@tiptap/extension-placeholder';
import { Bold, Heading2, Heading3, Italic, Link2, List, Quote, Underline as UnderlineIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

export function RichTextEditor({
  value,
  onChange,
}: {
  value: Record<string, unknown>;
  onChange: (json: Record<string, unknown>) => void;
}) {
  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit,
      Underline,
      Link.configure({ openOnClick: false, autolink: true }),
      Placeholder.configure({ placeholder: 'Write the story…' }),
    ],
    content: value,
    onUpdate: ({ editor: instance }) => {
      onChange(instance.getJSON() as Record<string, unknown>);
    },
  });

  useEffect(() => {
    if (!editor || editor.isDestroyed) return;
    const current = JSON.stringify(editor.getJSON());
    const next = JSON.stringify(value);
    if (current !== next) editor.commands.setContent(value, false);
  }, [value, editor]);

  if (!editor) return <div className="h-64 rounded-lg border border-border bg-hover/40" />;

  const tools: Array<{ label: string; icon: typeof Bold; active?: boolean; run: () => void }> = [
    { label: 'Heading 2', icon: Heading2, active: editor.isActive('heading', { level: 2 }), run: () => editor.chain().focus().toggleHeading({ level: 2 }).run() },
    { label: 'Heading 3', icon: Heading3, active: editor.isActive('heading', { level: 3 }), run: () => editor.chain().focus().toggleHeading({ level: 3 }).run() },
    { label: 'Bold', icon: Bold, active: editor.isActive('bold'), run: () => editor.chain().focus().toggleBold().run() },
    { label: 'Italic', icon: Italic, active: editor.isActive('italic'), run: () => editor.chain().focus().toggleItalic().run() },
    { label: 'Underline', icon: UnderlineIcon, active: editor.isActive('underline'), run: () => editor.chain().focus().toggleUnderline().run() },
    { label: 'List', icon: List, active: editor.isActive('bulletList'), run: () => editor.chain().focus().toggleBulletList().run() },
    { label: 'Quote', icon: Quote, active: editor.isActive('blockquote'), run: () => editor.chain().focus().toggleBlockquote().run() },
    {
      label: 'Link',
      icon: Link2,
      active: editor.isActive('link'),
      run: () => {
        const href = window.prompt('Link URL');
        if (href) editor.chain().focus().setLink({ href }).run();
      },
    },
  ];

  return (
    <div className="overflow-hidden rounded-lg border border-border">
      <div className="flex flex-wrap gap-1 border-b border-border bg-hover/40 p-2">
        {tools.map((tool) => {
          const Icon = tool.icon;
          return (
            <button
              key={tool.label}
              type="button"
              title={tool.label}
              onClick={tool.run}
              className={cn(
                'inline-flex h-8 w-8 items-center justify-center rounded-md text-fg-secondary hover:bg-hover hover:text-fg',
                tool.active && 'bg-selected text-primary',
              )}
            >
              <Icon className="h-4 w-4" />
            </button>
          );
        })}
      </div>
      <EditorContent editor={editor} className="prose-cms min-h-80 px-4 py-3 text-sm focus:outline-none" />
    </div>
  );
}
