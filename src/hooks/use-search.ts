import { parseSearchQuery, searchContent } from '@/services/content.service';
import type { ContentItem } from '@/types/content';
import { useInfiniteQuery } from '@tanstack/react-query';
import { useCallback, useMemo } from 'react';

/**
 * Search results for `query`, loaded page by page. Each page's cursor comes from
 * the page before it. A result that arrives after the query changed is ignored.
 */
export function useSearch(query: string) {
  const { data, isSuccess, isError, isFetching, isPending, isFetchingNextPage, ...result } =
    useInfiniteQuery({
      queryKey: ['contents', query],
      queryFn: ({ pageParam, signal }) =>
        searchContent(parseSearchQuery(query), { cursor: pageParam, signal }),
      initialPageParam: undefined as string | undefined,
      getNextPageParam: (page) => page.nextCursor,
    });
  const { fetchNextPage, refetch, hasNextPage } = result;

  const items = useMemo(() => uniqueById(data?.pages.flatMap((page) => page.items) ?? []), [data]);

  // Scroll events fire repeatedly, so ignore them while a request is running.
  const loadMore = useCallback(() => {
    if (hasNextPage && !isFetching) void fetchNextPage();
  }, [hasNextPage, isFetching, fetchNextPage]);

  return {
    items,
    total: data?.pages[0].total ?? 0,
    isLoading: isPending || isFetchingNextPage || (isError && isFetching),
    isSuccess,
    /** The search failed, so an empty `items` does not mean "no results". */
    isError,
    hasMore: hasNextPage,
    loadMore,
    retry: refetch,
  };
}

/** New content shifts offsets, so consecutive pages can repeat an item. */
function uniqueById(items: ContentItem[]): ContentItem[] {
  return [...new Map(items.map((item) => [item.id, item])).values()];
}
