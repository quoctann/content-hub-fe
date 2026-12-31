import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useState } from 'react';

const PAGE_SIZES = [10, 20, 50, 100];

interface PaginationProps {
  page: number;
  totalPages: number;
  pageSize: number;
  disabled: boolean;
  onPageChange: (page: number) => void;
  onPageSizeChange: (pageSize: number) => void;
}

export function Pagination({
  page,
  totalPages,
  pageSize,
  disabled,
  onPageChange,
  onPageSizeChange,
}: PaginationProps) {
  const goTo = (target: number) => onPageChange(Math.max(1, Math.min(target || 1, totalPages)));

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-2">
      <Select value={String(pageSize)} onValueChange={(value) => onPageSizeChange(Number(value))}>
        <SelectTrigger className="w-full sm:w-auto" aria-label="Page size">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {PAGE_SIZES.map((size) => (
            <SelectItem key={size} value={String(size)}>
              {size} / page
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-1">
        <Button
          id="admin-prev-page-btn"
          variant="outline"
          size="sm"
          className="w-full sm:w-auto"
          onClick={() => goTo(page - 1)}
          disabled={page <= 1 || disabled}
        >
          ← Prev
        </Button>
        <PageInput key={page} page={page} totalPages={totalPages} onSubmit={goTo} />
        <span className="text-muted-foreground text-sm">/ {totalPages}</span>
        <Button
          id="admin-next-page-btn"
          variant="outline"
          size="sm"
          className="w-full sm:w-auto"
          onClick={() => goTo(page + 1)}
          disabled={page >= totalPages || disabled}
        >
          Next →
        </Button>
      </div>
    </div>
  );
}

interface PageInputProps {
  page: number;
  totalPages: number;
  onSubmit: (page: number) => void;
}

/** Holds the number being typed. Mount with `key={page}` to follow the page. */
function PageInput({ page, totalPages, onSubmit }: PageInputProps) {
  const [draft, setDraft] = useState(String(page));

  function submit() {
    setDraft(String(page)); // shown again if the target is the current page
    onSubmit(Number(draft));
  }

  return (
    <Input
      id="admin-page-input"
      type="number"
      min={1}
      max={totalPages}
      value={draft}
      onChange={(event) => setDraft(event.target.value)}
      onBlur={submit}
      onKeyDown={(event) => {
        if (event.key === 'Enter') submit();
      }}
      className="w-20 text-center"
      aria-label="Page number"
    />
  );
}
