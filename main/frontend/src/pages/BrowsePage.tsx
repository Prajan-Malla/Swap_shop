import { useEffect, useState } from "react";
import { useSearchParams } from "react-router";
import { errorMessage, getListings } from "../api.ts";
import { ListingCard } from "../components/ListingCard.tsx";
import { ErrorNotice } from "../components/Notice.tsx";
import type { Listing } from "../types.ts";
import { useCategories } from "../useCategories.ts";

/**
 * Browse + search + category filter. Search runs on the server; the current
 * keyword and category live in the URL (?q=&category=) so Back keeps them.
 */
export function BrowsePage() {
  const { categories } = useCategories();
  const [searchParams, setSearchParams] = useSearchParams();
  const keyword = searchParams.get("q") ?? "";
  const categoryId = searchParams.get("category") ?? "";

  const [searchInput, setSearchInput] = useState(keyword);
  const [listings, setListings] = useState<Listing[]>([]);
  const [page, setPage] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [totalCount, setTotalCount] = useState(0);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState("");

  // Which filter combination the shown results belong to; while it differs
  // from the current filters, the first page is still loading.
  const filterKey = `${keyword}\u0000${categoryId}`;
  const [loadedKey, setLoadedKey] = useState<string | null>(null);
  const loading = loadedKey !== filterKey || loadingMore;

  // Debounce typing, then put the keyword in the URL.
  useEffect(() => {
    if (searchInput === keyword) return;
    const timer = setTimeout(() => {
      setSearchParams((params) => {
        if (searchInput.trim()) params.set("q", searchInput);
        else params.delete("q");
        return params;
      }, { replace: true });
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput, keyword, setSearchParams]);

  // Reload the first page whenever the filters change.
  useEffect(() => {
    let cancelled = false;
    const key = `${keyword}\u0000${categoryId}`;

    getListings({ page: 0, keyword, categoryId })
      .then((data) => {
        if (cancelled) return;
        setListings(data.listings);
        setPage(0);
        setHasMore(data.hasMore);
        setTotalCount(data.totalCount);
        setError("");
      })
      .catch((err) => {
        if (cancelled) return;
        setListings([]);
        setHasMore(false);
        setTotalCount(0);
        setError(errorMessage(err, "Could not load listings."));
      })
      .finally(() => !cancelled && setLoadedKey(key));

    return () => {
      cancelled = true;
    };
  }, [keyword, categoryId]);

  async function loadMore() {
    setLoadingMore(true);
    setError("");
    try {
      const data = await getListings({ page: page + 1, keyword, categoryId });
      setListings((previous) => {
        const seen = new Set(previous.map((item) => item.id));
        return [...previous, ...data.listings.filter((item) => !seen.has(item.id))];
      });
      setPage(page + 1);
      setHasMore(data.hasMore);
      setTotalCount(data.totalCount);
    } catch (err) {
      setError(errorMessage(err, "Could not load more listings."));
    } finally {
      setLoadingMore(false);
    }
  }

  function setCategory(value: string) {
    setSearchParams((params) => {
      if (value) params.set("category", value);
      else params.delete("category");
      return params;
    }, { replace: true });
  }

  function clearFilters() {
    setSearchInput("");
    setSearchParams({}, { replace: true });
  }

  const filtered = Boolean(keyword || categoryId);

  return (
    <section className="browse-section">
      <div className="card-heading">
        <h1>Browse listings</h1>
        <p>Find something useful on campus.</p>
      </div>

      <div className="browse-controls">
        <label className="search-box">
          <span>Search</span>
          <input
            type="search"
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
            placeholder="Search by name or description..."
          />
        </label>

        <label className="category-filter">
          <span>Category</span>
          <select value={categoryId} onChange={(event) => setCategory(event.target.value)}>
            <option value="">All categories</option>
            {categories.map((category) => (
              <option key={category.id} value={String(category.id)}>{category.name}</option>
            ))}
          </select>
        </label>
      </div>

      <div className="results-row">
        <span aria-live="polite">
          {loading && listings.length === 0
            ? "Searching..."
            : `${totalCount} listing${totalCount === 1 ? "" : "s"} found`}
        </span>
        {filtered && (
          <button type="button" className="clear-filter-button" onClick={clearFilters}>Clear filters</button>
        )}
      </div>

      <ErrorNotice message={error} />

      <div className="listing-grid">
        {listings.map((item) => (
          <ListingCard key={item.id} listing={item} />
        ))}
      </div>

      {!loading && !error && listings.length === 0 && (
        <p className="empty-listings">
          {filtered ? "No listings match your search or category." : "No listings yet. Be the first to post an item!"}
        </p>
      )}

      {loading && listings.length > 0 && <p className="loading-message">Loading...</p>}

      {hasMore && (
        <button type="button" className="primary-button load-more-button" disabled={loading} onClick={loadMore}>
          {loading ? "Loading..." : "Load more listings"}
        </button>
      )}

      {!hasMore && listings.length > 0 && <p className="end-message">You've reached the end of the listings.</p>}
    </section>
  );
}
