import { BulkActionBar } from './BulkActionBar';
import { ColumnMenu } from './ColumnMenu';
import { columns, type ContentTableMeta } from './columns';
import type { HideInput } from '@/features/admin/hooks/use-admin-contents';
import { useLocalStorageState } from '@/hooks/use-local-storage-state';
import type { AdminContent } from '@/types/admin';
import {
  flexRender,
  getCoreRowModel,
  getSortedRowModel,
  useReactTable,
  type ColumnSizingState,
  type SortingState,
  type VisibilityState,
} from '@tanstack/react-table';
import { useState } from 'react';

const SORT_KEY = 'admin-table-sort';
const SIZE_KEY = 'admin-table-col-size';
const VISIBILITY_KEY = 'admin-table-column-visibility-v1';
const SKELETON_ROWS = 7;

interface ContentTableProps {
  data: AdminContent[];
  loading: boolean;
  /** IDs whose visibility is being changed. */
  hidingIds: number[];
  /** Reports its own errors; rejects so that the selection is kept. */
  onHide: (input: HideInput) => Promise<void>;
  onEdit: (item: AdminContent) => void;
  onDelete: (ids: number[]) => void;
}

export function ContentTable({
  data,
  loading,
  hidingIds,
  onHide,
  onEdit,
  onDelete,
}: ContentTableProps) {
  const [sorting, setSorting] = useLocalStorageState<SortingState>(SORT_KEY, []);
  const [columnSizing, setColumnSizing] = useLocalStorageState<ColumnSizingState>(SIZE_KEY, {});
  const [columnVisibility, setColumnVisibility] = useLocalStorageState<VisibilityState>(
    VISIBILITY_KEY,
    {},
  );
  const [rowSelection, setRowSelection] = useState<Record<string, boolean>>({});

  const meta: ContentTableMeta = {
    hidingIds,
    onToggleHide: (item) => {
      onHide({ ids: [item.id], hidden: !item.is_hidden }).catch(() => undefined);
    },
    onEdit,
    onDelete: (item) => onDelete([item.id]),
  };

  // eslint-disable-next-line react-hooks/incompatible-library -- the React Compiler is not used here
  const table = useReactTable({
    data,
    columns,
    meta,
    state: { sorting, columnSizing, rowSelection, columnVisibility },
    onSortingChange: setSorting,
    onColumnSizingChange: setColumnSizing,
    onRowSelectionChange: setRowSelection,
    onColumnVisibilityChange: setColumnVisibility,
    getRowId: (row) => String(row.id),
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    columnResizeMode: 'onChange',
    enableColumnResizing: true,
    enableRowSelection: true,
  });

  // Only rows on the current page count, even if others were selected before.
  const selectedIds = table.getSelectedRowModel().rows.map((row) => row.original.id);
  const clearSelection = () => setRowSelection({});

  return (
    <>
      {selectedIds.length > 0 && (
        <BulkActionBar
          count={selectedIds.length}
          busy={hidingIds.length > 0}
          onHide={(hidden) => {
            onHide({ ids: selectedIds, hidden }).then(clearSelection, () => undefined);
          }}
          onDelete={() => onDelete(selectedIds)}
          onClear={clearSelection}
        />
      )}

      <div className="mb-2 flex justify-end">
        <ColumnMenu
          table={table}
          onReset={() => {
            setColumnVisibility({});
            setColumnSizing({});
            setSorting([]);
          }}
        />
      </div>

      <div className="border border-border rounded-lg overflow-x-auto bg-card relative">
        {loading && (
          <div className="absolute inset-0 flex items-center justify-center bg-background/50 z-10">
            <div className="flex items-center gap-2">
              <span className="inline-block w-4 h-4 border-2 border-current border-r-transparent rounded-full animate-spin" />
              <span className="text-sm text-muted-foreground">Loading…</span>
            </div>
          </div>
        )}
        <table
          className="table-fixed border-collapse text-sm"
          style={{ width: table.getTotalSize(), minWidth: '100%' }}
        >
          <thead>
            {table.getHeaderGroups().map((hg) => (
              <tr key={hg.id} className="border-b border-border">
                {hg.headers.map((header) => (
                  <th
                    key={header.id}
                    className={`relative text-left px-3 py-2 font-semibold text-muted-foreground ${header.column.getCanSort() ? 'cursor-pointer hover:bg-muted select-none' : ''}`}
                    style={{ width: header.getSize() }}
                    onClick={header.column.getToggleSortingHandler()}
                  >
                    <div className="flex items-center gap-1">
                      {flexRender(header.column.columnDef.header, header.getContext())}
                      {header.column.getCanSort() && (
                        <span className="text-xs text-muted-foreground">
                          {header.column.getIsSorted() === 'asc'
                            ? ' ↑'
                            : header.column.getIsSorted() === 'desc'
                              ? ' ↓'
                              : ' ↕'}
                        </span>
                      )}
                    </div>
                    {/* Resize handle */}
                    {header.column.getCanResize() && (
                      <div
                        className={`select-none touch-none w-4 h-full absolute right-[-8px] top-0 z-10 cursor-col-resize after:absolute after:left-[7px] after:top-0 after:h-full after:w-px after:bg-border hover:after:bg-primary ${header.column.getIsResizing() ? 'bg-primary/20' : ''}`}
                        onMouseDown={(event) => {
                          event.stopPropagation();
                          header.getResizeHandler()(event);
                        }}
                        onTouchStart={(event) => {
                          event.stopPropagation();
                          header.getResizeHandler()(event);
                        }}
                        onClick={(e) => e.stopPropagation()}
                      />
                    )}
                  </th>
                ))}
              </tr>
            ))}
          </thead>
          <tbody>
            {loading && table.getRowModel().rows.length === 0 && (
              <>
                {Array.from({ length: SKELETON_ROWS }).map((_, rowIndex) => (
                  <tr key={`skeleton-${rowIndex}`} className="border-b border-border">
                    {table.getVisibleLeafColumns().map((column) => (
                      <td key={column.id} className="px-4 py-3">
                        <div className="h-4 rounded bg-muted/40 animate-pulse" />
                      </td>
                    ))}
                  </tr>
                ))}
              </>
            )}
            {!loading && table.getRowModel().rows.length === 0 && (
              <tr>
                <td
                  colSpan={table.getVisibleLeafColumns().length}
                  className="px-4 py-6 text-center text-muted-foreground"
                >
                  No records found.
                </td>
              </tr>
            )}
            {table.getRowModel().rows.map((row) => (
              <tr
                key={row.id}
                className={`border-b border-border hover:bg-muted/50 transition-colors ${row.getIsSelected() ? 'bg-primary/5' : ''}`}
              >
                {row.getVisibleCells().map((cell) => (
                  <td
                    key={cell.id}
                    className="px-3 py-2 text-sm"
                    style={{ width: cell.column.getSize() }}
                  >
                    {flexRender(cell.column.columnDef.cell, cell.getContext())}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
