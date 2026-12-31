import { Button } from '@/components/ui/button';
import { AddContentDialog } from '@/features/admin/components/AddContentDialog';
import { ContentTable } from '@/features/admin/components/ContentTable';
import { DashboardHeader } from '@/features/admin/components/DashboardHeader';
import { DeleteConfirmDialog } from '@/features/admin/components/DeleteConfirmDialog';
import { EditContentDialog } from '@/features/admin/components/EditContentDialog';
import { FilterBar } from '@/features/admin/components/FilterBar';
import { Pagination } from '@/features/admin/components/Pagination';
import {
  useAdminContents,
  useDeleteContents,
  useHideContents,
} from '@/features/admin/hooks/use-admin-contents';
import type { AdminContent, AdminSearchFilter } from '@/types/admin';
import { useState } from 'react';

export default function AdminDashboard() {
  const [filter, setFilter] = useState<AdminSearchFilter>({ q: '', type: '', visible: '' });
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<AdminContent | null>(null);
  const [deletingIds, setDeletingIds] = useState<number[]>([]);

  const contents = useAdminContents(filter, page, pageSize);
  const hideContents = useHideContents();
  const deleteContents = useDeleteContents();

  const items = contents.data?.items ?? [];
  const totalPages = contents.data?.pagination.total_pages ?? 1;
  const totalCount = contents.data?.pagination.total_count ?? 0;

  // Deleting the last rows of the last page leaves the current page out of range.
  if (contents.data && !contents.isPlaceholderData && page > totalPages) setPage(totalPages);

  return (
    <div className="min-h-screen bg-background text-foreground">
      <DashboardHeader />

      <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8 max-w-7xl mx-auto w-full">
        <div className="flex flex-col gap-4 mb-6">
          <h2 className="text-2xl font-bold text-foreground">Manage content</h2>
          <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
            <FilterBar
              filter={filter}
              onChange={(change) => {
                setFilter((current) => ({ ...current, ...change }));
                setPage(1);
              }}
            />
            <Button id="admin-add-btn" className="w-full sm:w-auto" onClick={() => setAdding(true)}>
              + Add
            </Button>
          </div>
        </div>

        {contents.isError && (
          <div
            className="bg-destructive/10 border border-destructive/30 rounded-md px-4 py-3 mb-6 text-destructive text-sm flex items-center gap-2"
            role="alert"
          >
            <span>⚠ Failed to load content.</span>
            <Button variant="outline" size="sm" onClick={() => contents.refetch()}>
              Try again
            </Button>
          </div>
        )}

        <ContentTable
          data={items}
          loading={contents.isFetching}
          hidingIds={hideContents.isPending ? hideContents.variables.ids : []}
          onHide={hideContents.mutateAsync}
          onEdit={setEditing}
          onDelete={setDeletingIds}
        />

        <div className="mt-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between text-sm text-muted-foreground">
          <span>
            Showing {items.length} / {totalCount} records
          </span>
          <Pagination
            page={page}
            totalPages={totalPages}
            pageSize={pageSize}
            disabled={contents.isFetching}
            onPageChange={setPage}
            onPageSizeChange={(size) => {
              setPageSize(size);
              setPage(1);
            }}
          />
        </div>
      </main>

      {adding && <AddContentDialog onAdded={() => setPage(1)} onClose={() => setAdding(false)} />}

      {editing && (
        <EditContentDialog
          key={editing.id}
          item={editing}
          items={items}
          onNavigate={setEditing}
          onClose={() => setEditing(null)}
        />
      )}

      {deletingIds.length > 0 && (
        <DeleteConfirmDialog
          count={deletingIds.length}
          loading={deleteContents.isPending}
          onCancel={() => setDeletingIds([])}
          onConfirm={() =>
            deleteContents.mutate(deletingIds, { onSuccess: () => setDeletingIds([]) })
          }
        />
      )}
    </div>
  );
}
