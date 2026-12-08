import { PackageSearch, Search } from "lucide-react";
import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { EmptyState } from "../components/EmptyState";
import { LoadingSpinner } from "../components/LoadingSpinner";
import { ProductCard } from "../components/ProductCard";
import {
  fetchCategories,
  fetchPublicProducts,
  fetchPublicStores,
} from "../services/storefrontApi";
import type { Category, Product, Store } from "../types";

export function CatalogPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [categories, setCategories] = useState<Category[]>([]);
  const [stores, setStores] = useState<Store[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);

  const search = searchParams.get("search") || "";
  const category = searchParams.get("category") || "";
  const store = searchParams.get("store") || "";
  const sort = searchParams.get("sort") || "newest";
  const featured = searchParams.get("featured") === "true";

  const [searchInput, setSearchInput] = useState(search);

  useEffect(() => {
    setSearchInput(search);
  }, [search]);

  useEffect(() => {
    Promise.all([fetchCategories(), fetchPublicStores({ limit: 50 })])
      .then(([cats, st]) => {
        setCategories(cats);
        setStores(st);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetchPublicProducts({
      search: search || undefined,
      category: category || undefined,
      store: store || undefined,
      sort,
      featured: featured || undefined,
      limit: 24,
    })
      .then((res) => {
        if (!active) return;
        setProducts(res.items);
        setTotal(res.pagination.total);
      })
      .catch(() => {
        if (active) setProducts([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [search, category, store, sort, featured]);

  function updateParam(key: string, value: string) {
    const next = new URLSearchParams(searchParams);
    if (value) {
      next.set(key, value);
    } else {
      next.delete(key);
    }
    setSearchParams(next);
  }

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    updateParam("search", searchInput.trim());
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 border-b border-[#E5E1D8] pb-6 md:flex-row md:items-end">
        <div>
          <p className="font-mono text-[11px] tracking-widest text-[#8C8A82] uppercase">
            Marketplace Catalog
          </p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight text-[#171715]">
            {featured ? "Featured Products" : "All Products"}
          </h1>
          <p className="mt-1 text-sm text-[#5C5B56]">
            {total} {total === 1 ? "product" : "products"} available across independent stores
          </p>
        </div>

        <form onSubmit={handleSearchSubmit} className="flex w-full gap-2 md:w-80">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#8C8A82]" />
            <input
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search catalog..."
              className="w-full rounded-md border border-[#E5E1D8] bg-white py-2 pr-3 pl-9 text-sm focus:border-[#4D5D42] focus:outline-none"
            />
          </div>
          <button
            type="submit"
            className="rounded-md bg-[#171715] px-4 py-2 text-sm font-medium text-white hover:bg-[#4D5D42]"
          >
            Go
          </button>
        </form>
      </div>

      {/* Filters Toolbar */}
      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={category}
            onChange={(e) => updateParam("category", e.target.value)}
            aria-label="Filter by category"
            className="rounded-md border border-[#E5E1D8] bg-white px-3 py-1.5 text-sm text-[#171715] focus:border-[#4D5D42] focus:outline-none"
          >
            <option value="">All Categories</option>
            {categories.map((c) => (
              <option key={c.id} value={c.slug}>
                {c.name}
              </option>
            ))}
          </select>

          <select
            value={store}
            onChange={(e) => updateParam("store", e.target.value)}
            aria-label="Filter by store"
            className="rounded-md border border-[#E5E1D8] bg-white px-3 py-1.5 text-sm text-[#171715] focus:border-[#4D5D42] focus:outline-none"
          >
            <option value="">All Stores</option>
            {stores.map((s) => (
              <option key={s.id} value={s.slug}>
                {s.name}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => updateParam("featured", featured ? "" : "true")}
            className={`rounded-md border px-3 py-1.5 text-sm transition-colors ${
              featured
                ? "border-[#4D5D42] bg-[#EBF0E6] font-medium text-[#3B4832]"
                : "border-[#E5E1D8] bg-white text-[#5C5B56] hover:text-[#171715]"
            }`}
          >
            Featured Only
          </button>

          {(search || category || store || featured) && (
            <button
              type="button"
              onClick={() => setSearchParams({})}
              className="px-2 py-1 text-xs font-medium text-[#5C5B56] underline underline-offset-4 hover:text-[#171715]"
            >
              Reset filters
            </button>
          )}
        </div>

        <select
          value={sort}
          onChange={(e) => updateParam("sort", e.target.value)}
          aria-label="Sort products"
          className="rounded-md border border-[#E5E1D8] bg-white px-3 py-1.5 text-sm text-[#171715] focus:border-[#4D5D42] focus:outline-none"
        >
          <option value="newest">Newest Arrivals</option>
          <option value="price_asc">Price: Low to High</option>
          <option value="price_desc">Price: High to Low</option>
          <option value="name_asc">Name: A to Z</option>
        </select>
      </div>

      <div className="mt-8">
        {loading ? (
          <LoadingSpinner label="Loading catalog..." />
        ) : products.length === 0 ? (
          <EmptyState
            icon={<PackageSearch className="h-5 w-5" />}
            title="No matching products"
            description="Try adjusting your search keywords, category, or store filters."
            action={
              <button
                type="button"
                onClick={() => setSearchParams({})}
                className="rounded-md bg-[#171715] px-4 py-2 text-sm font-medium text-white"
              >
                Clear Filters
              </button>
            }
          />
        ) : (
          <div className="grid grid-cols-2 gap-x-5 gap-y-8 md:grid-cols-3 lg:grid-cols-4">
            {products.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
