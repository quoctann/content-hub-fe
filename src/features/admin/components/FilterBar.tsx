import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import type { AdminSearchFilter } from '@/types/admin';
import { useEffect, useRef, useState } from 'react';

const SEARCH_DELAY_MS = 500;
/** Radix Select reserves '' for "nothing selected", so "all" needs a value. */
const ALL = 'all';

const TYPE_OPTIONS = { [ALL]: 'All types', text: 'Text', image: 'Image', video: 'Video' };
const VISIBILITY_OPTIONS = { [ALL]: 'All visibility', true: 'Visible only', false: 'Hidden only' };

interface FilterBarProps {
  filter: AdminSearchFilter;
  onChange: (change: Partial<AdminSearchFilter>) => void;
}

export function FilterBar({ filter, onChange }: FilterBarProps) {
  const [search, setSearch] = useState(filter.q ?? '');
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  function handleSearch(q: string) {
    setSearch(q);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => onChange({ q }), SEARCH_DELAY_MS);
  }

  return (
    <>
      <Input
        id="admin-search-input"
        type="search"
        placeholder="Search by keyword…"
        aria-label="Search content"
        value={search}
        onChange={(event) => handleSearch(event.target.value)}
        className="w-full sm:flex-1 sm:min-w-60"
      />
      <FilterSelect
        label="Type"
        options={TYPE_OPTIONS}
        value={filter.type}
        onChange={(type) => onChange({ type: type as AdminSearchFilter['type'] })}
      />
      <FilterSelect
        label="Visibility"
        options={VISIBILITY_OPTIONS}
        value={filter.visible}
        onChange={(visible) => onChange({ visible: visible as AdminSearchFilter['visible'] })}
      />
    </>
  );
}

interface FilterSelectProps {
  label: string;
  options: Record<string, string>;
  value?: string;
  /** Receives '' for "all". */
  onChange: (value: string) => void;
}

function FilterSelect({ label, options, value, onChange }: FilterSelectProps) {
  return (
    <Select value={value || ALL} onValueChange={(next) => onChange(next === ALL ? '' : next)}>
      <SelectTrigger className="w-full sm:w-auto" aria-label={label}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {Object.entries(options).map(([option, text]) => (
          <SelectItem key={option} value={option}>
            {text}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
