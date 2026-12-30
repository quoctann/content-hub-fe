import { Button } from '@/components/ui/button';

interface BulkActionBarProps {
  count: number;
  busy: boolean;
  onHide: (hidden: boolean) => void;
  onDelete: () => void;
  onClear: () => void;
}

export function BulkActionBar({ count, busy, onHide, onDelete, onClear }: BulkActionBarProps) {
  return (
    <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center bg-primary text-primary-foreground px-4 py-3 rounded-lg">
      <span className="font-semibold">
        {count} row{count > 1 ? 's' : ''} selected
      </span>
      <div className="flex flex-col gap-2 sm:flex-row sm:gap-2 ml-auto">
        <Button variant="secondary" size="sm" onClick={() => onHide(false)} disabled={busy}>
          {busy ? '…' : 'Bulk Show'}
        </Button>
        <Button variant="secondary" size="sm" onClick={() => onHide(true)} disabled={busy}>
          {busy ? '…' : 'Bulk Hide'}
        </Button>
        <Button
          variant="secondary"
          size="sm"
          onClick={onDelete}
          disabled={busy}
          className="bg-red-600 text-white hover:bg-red-700 border-none"
        >
          Bulk Delete
        </Button>
        <Button variant="secondary" size="sm" onClick={onClear}>
          Clear
        </Button>
      </div>
    </div>
  );
}
