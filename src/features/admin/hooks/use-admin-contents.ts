import {
  adminBulkDeleteContent,
  adminCreateContent,
  adminDeleteContent,
  adminListContent,
  adminToggleHide,
  adminUpdateContent,
} from '@/services/admin.service';
import type { AdminContentUpdatePayload, AdminSearchFilter } from '@/types/admin';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';

const contentsKey = ['admin', 'contents'] as const;

/** One page of the admin list. The previous page stays visible while loading. */
export function useAdminContents(filter: AdminSearchFilter, page: number, pageSize: number) {
  return useQuery({
    queryKey: [...contentsKey, filter, page, pageSize],
    queryFn: ({ signal }) => adminListContent(filter, page, pageSize, signal),
    placeholderData: keepPreviousData,
  });
}

/** Reloads every admin list, e.g. after an upload. */
export function useRefreshContents() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: contentsKey });
}

interface MutationMessages<Input> {
  success: (input: Input) => string;
  /** Omit when the caller shows the error itself. */
  failure?: (error: Error) => string;
}

/** Runs a write, announces the outcome and reloads the lists either way. */
function useContentMutation<Input, Output>(
  mutationFn: (input: Input) => Promise<Output>,
  { success, failure }: MutationMessages<Input>,
) {
  const refresh = useRefreshContents();
  return useMutation({
    mutationFn,
    onSuccess: (_, input) => {
      toast.success(success(input));
    },
    onError: (error) => {
      if (failure) toast.error(failure(error));
    },
    onSettled: () => {
      void refresh();
    },
  });
}

export function useCreateContent() {
  return useContentMutation(adminCreateContent, { success: () => 'Content added.' });
}

export function useUpdateContent() {
  return useContentMutation(
    ({ id, payload }: { id: number; payload: AdminContentUpdatePayload }) =>
      adminUpdateContent(id, payload),
    { success: () => 'Content updated successfully.' },
  );
}

export function useDeleteContents() {
  return useContentMutation(
    (ids: number[]) =>
      ids.length === 1 ? adminDeleteContent(ids[0]) : adminBulkDeleteContent(ids),
    {
      success: (ids) => (ids.length === 1 ? 'Content deleted.' : `${ids.length} items deleted.`),
      failure: () => 'Failed to delete. Please try again.',
    },
  );
}

export interface HideInput {
  ids: number[];
  hidden: boolean;
}

export function useHideContents() {
  return useContentMutation(hideAll, {
    success: ({ hidden }) => `Content ${hidden ? 'hidden' : 'shown'}.`,
    failure: (error) => error.message,
  });
}

/** The API hides one item at a time, so part of a selection can fail. */
async function hideAll({ ids, hidden }: HideInput): Promise<void> {
  const results = await Promise.allSettled(ids.map((id) => adminToggleHide(id, hidden)));
  const failed = results.filter((result) => result.status === 'rejected').length;
  if (failed > 0) throw new Error(`${failed} of ${ids.length} items could not be updated.`);
}
