import { ContentList } from '@/components/content/ContentList';
import { Layout } from '@/components/layout/Layout';
import { SearchBar } from '@/components/search/SearchBar';
import { useSearch } from '@/hooks/use-search';
import { useSearchHistoryStore } from '@/stores/search-history.store';
import { useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';

/** The search box text for a URL. Menu links use `?type=image` for `@image`. */
function queryFromParams(params: URLSearchParams): string {
  const query = params.get('q') ?? '';
  const type = params.get('type');
  return type ? `@${type} ${query}`.trim() : query;
}

export default function Search() {
  const [searchParams, setSearchParams] = useSearchParams();
  const query = queryFromParams(searchParams);
  const { items, total, isLoading, isSuccess, isError, hasMore, loadMore, retry } =
    useSearch(query);

  const recentSearches = useSearchHistoryStore((state) => state.recentSearches);
  const addSearch = useSearchHistoryStore((state) => state.addSearch);
  useEffect(() => {
    if (isSuccess) addSearch(query);
  }, [isSuccess, query, addSearch]);

  return (
    <Layout>
      <div className="container py-8">
        <div className="mb-8">
          <SearchBar
            onSearch={(next) => setSearchParams(next.trim() ? { q: next } : {})}
            initialValue={query}
            recentSearches={recentSearches}
            showRecentSearches={true}
          />
          {total > 0 && !isLoading && (
            <p className="mt-4 text-sm text-muted-foreground">tìm thấy {total} kết quả</p>
          )}
        </div>

        <ContentList
          items={items}
          isLoading={isLoading}
          isError={isError}
          hasMore={hasMore}
          onLoadMore={loadMore}
          onRetry={retry}
        />
      </div>
    </Layout>
  );
}
