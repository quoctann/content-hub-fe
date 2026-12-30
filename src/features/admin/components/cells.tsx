import { Button } from '@/components/ui/button';
import type { AdminContent } from '@/types/admin';
import type { ContentType } from '@/types/content';

const TYPE_COLORS: Record<ContentType, string> = {
  text: 'bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-200',
  video: 'bg-purple-100 text-purple-700 dark:bg-purple-900 dark:text-purple-200',
  image: 'bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-200',
};

export function TypeBadge({ type }: { type: ContentType }) {
  return (
    <span className={`px-2 py-1 rounded-full text-xs font-semibold uppercase ${TYPE_COLORS[type]}`}>
      {type}
    </span>
  );
}

export function VisibilityLabel({ hidden }: { hidden: boolean }) {
  const color = hidden ? 'text-red-600 dark:text-red-400' : 'text-green-600 dark:text-green-400';
  return <span className={`text-xs font-semibold ${color}`}>{hidden ? 'Hidden' : 'Visible'}</span>;
}

export function TextPreview({ text, muted = true }: { text: string | null; muted?: boolean }) {
  return (
    <span title={text ?? ''} className={`block truncate ${muted ? 'text-muted-foreground' : ''}`}>
      {text || '—'}
    </span>
  );
}

export function Thumbnail({ item }: { item: AdminContent }) {
  if (!item.link || item.type === 'text') {
    return <span className="text-muted-foreground text-sm">—</span>;
  }
  const className = 'w-12 h-12 object-cover rounded border border-border';
  if (item.type === 'video') {
    return <video src={item.link} muted preload="metadata" className={className} />;
  }
  return (
    <img
      src={item.link}
      alt={item.title ?? 'image'}
      className={className}
      loading="lazy"
      onError={(event) => {
        event.currentTarget.style.display = 'none';
      }}
    />
  );
}

export interface RowActionHandlers {
  onToggleHide: (item: AdminContent) => void;
  onEdit: (item: AdminContent) => void;
  onDelete: (item: AdminContent) => void;
}

interface RowActionsProps extends RowActionHandlers {
  item: AdminContent;
  hiding: boolean;
}

export function RowActions({ item, hiding, onToggleHide, onEdit, onDelete }: RowActionsProps) {
  const hideLabel = item.is_hidden ? 'Show' : 'Hide';
  const hideColor = item.is_hidden
    ? 'border-green-600 text-green-600 hover:bg-green-50 dark:hover:bg-green-950 hover:text-green-600'
    : 'border-orange-600 text-orange-600 hover:bg-orange-50 dark:hover:bg-orange-950 hover:text-orange-600';
  return (
    <div className="flex flex-wrap gap-1">
      <Button
        variant="outline"
        size="sm"
        className={`h-7 px-2 text-xs ${hideColor}`}
        title={hideLabel}
        disabled={hiding}
        onClick={() => onToggleHide(item)}
      >
        {hiding ? '…' : hideLabel}
      </Button>
      <Button
        variant="outline"
        size="sm"
        className="h-7 px-2 text-xs border-blue-600 text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-950 hover:text-blue-600"
        onClick={() => onEdit(item)}
      >
        Edit
      </Button>
      <Button
        variant="outline"
        size="sm"
        className="h-7 px-2 text-xs border-red-600 text-red-600 hover:bg-red-50 dark:hover:bg-red-950 hover:text-red-600"
        onClick={() => onDelete(item)}
      >
        Delete
      </Button>
    </div>
  );
}
