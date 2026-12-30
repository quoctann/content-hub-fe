import { Checkbox } from '@/components/ui/checkbox';
import type { AdminContent } from '@/types/admin';
import { createColumnHelper } from '@tanstack/react-table';
import {
  RowActions,
  TextPreview,
  Thumbnail,
  TypeBadge,
  VisibilityLabel,
  type RowActionHandlers,
} from './cells';

const helper = createColumnHelper<AdminContent>();

/** Passed as the table's `meta`, so that the columns themselves never change. */
export interface ContentTableMeta extends RowActionHandlers {
  /** IDs whose visibility is being changed. */
  hidingIds: number[];
}

/**
 * Constant on purpose: React Table renders `cell` functions as components, so
 * recreating them would remount every cell, images included, on each render.
 */
export const columns = [
  helper.display({
    id: 'select',
    size: 40,
    minSize: 40,
    maxSize: 54,
    enableResizing: false,
    enableHiding: false,
    header: ({ table }) => (
      <Checkbox
        checked={table.getIsAllRowsSelected() || (table.getIsSomeRowsSelected() && 'indeterminate')}
        onCheckedChange={(value) => table.toggleAllRowsSelected(!!value)}
        aria-label="Select all"
        className="ml-1"
      />
    ),
    cell: ({ row }) => (
      <Checkbox
        checked={row.getIsSelected()}
        onCheckedChange={(value) => row.toggleSelected(!!value)}
        aria-label={`Select row ${row.original.id}`}
        className="ml-1"
      />
    ),
  }),
  helper.accessor('id', {
    header: 'ID',
    size: 70,
    minSize: 55,
    maxSize: 140,
    cell: (cell) => (
      <span className="text-xs font-mono text-muted-foreground">{cell.getValue()}</span>
    ),
  }),
  helper.accessor('type', {
    header: 'Type',
    size: 80,
    minSize: 65,
    maxSize: 130,
    cell: (cell) => <TypeBadge type={cell.getValue()} />,
  }),
  helper.accessor('is_hidden', {
    header: 'Visible',
    size: 80,
    minSize: 70,
    maxSize: 140,
    cell: (cell) => <VisibilityLabel hidden={cell.getValue()} />,
  }),
  helper.accessor('title', {
    header: 'Title',
    size: 180,
    minSize: 120,
    maxSize: 420,
    cell: (cell) => <TextPreview text={cell.getValue()} muted={false} />,
  }),
  helper.accessor('text_data', {
    header: 'Text Data',
    size: 200,
    minSize: 140,
    maxSize: 500,
    cell: (cell) => <TextPreview text={cell.getValue()} />,
  }),
  helper.accessor('ocr_text', {
    header: 'OCR Text',
    size: 180,
    minSize: 140,
    maxSize: 500,
    cell: (cell) => <TextPreview text={cell.getValue()} />,
  }),
  helper.accessor('caption', {
    header: 'Caption',
    size: 160,
    minSize: 120,
    maxSize: 420,
    cell: (cell) => <TextPreview text={cell.getValue()} />,
  }),
  helper.display({
    id: 'thumbnail',
    header: 'Thumbnail',
    size: 80,
    minSize: 70,
    maxSize: 140,
    cell: ({ row }) => <Thumbnail item={row.original} />,
  }),
  helper.accessor('updated_at', {
    header: 'Last Update',
    size: 160,
    minSize: 130,
    maxSize: 260,
    cell: (cell) => {
      const updatedAt = cell.getValue();
      return updatedAt ? new Date(updatedAt).toLocaleString() : '—';
    },
  }),
  helper.display({
    id: 'actions',
    header: 'Actions',
    size: 180,
    minSize: 150,
    maxSize: 300,
    enableHiding: false,
    cell: ({ row, table }) => {
      const { hidingIds, ...handlers } = table.options.meta as ContentTableMeta;
      return (
        <RowActions
          item={row.original}
          hiding={hidingIds.includes(row.original.id)}
          {...handlers}
        />
      );
    },
  }),
];
