import { Search, Store as StoreIcon } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { EmptyState } from "../components/EmptyState";
import { LoadingSpinner } from "../components/LoadingSpinner";
import { ProductCard } from "../components/ProductCard";
import {
  fetchCategories,
  fetchPublicProducts,
  fetchPublicStore,
} from "../services/storefrontApi";
import type { Category, Product, Store } from "../types";
import { resolveMediaUrl } from "../utils/format";

export function StorePage() {
  const { slug } = useParams<{ slug: string }>();
  const [store, setStore] = useState<Store | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [sort, setSort] = useState("newest");
  const [loading, setLoading] = useState(true);
  const [productsLoading, setProductsLoading] = useState(false);

  useEffect(() => {
    if (!slug) return;
    let active = true;
    setLoading(true);
    Promise.all([fetchPublicStore(slug), fetchCategories()])
      .then(([storeData, cats]) => {
        if (!active) return;
        setStore(storeData);
        setCategories(cats);
      })
      .catch(() => {
        if (active) setStore(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [slug]);

  useEffect(() => {
    if (!slug) return;
    let active = true;
    const timer = window.setTimeout(() => {
      setProductsLoading(true);
      fetchPublicProducts({
        store: slug,
        search: search.trim() || undefined,
        category: category || undefined,
        sort,
        limit: 40,
      })
        .then((res) => {
          if (active) setProducts(res.items);
        })
        .finally(() => {
          if (active) setProductsLoading(false);
        });
    }, 150);

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [slug, search, category, sort]);

  if (loading) {
    return <LoadingSpinner fullPage label="Loading storefront..." />;
  }

  if (!store) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16">
        <EmptyState
          title="Store not found"
          description="This store may be inactive or no longer exists."
          action={
            <Link
              to="/stores"
              className="rounded-md bg-[#171715] px-4 py-2 text-sm font-medium text-white"
            >
              Browse All Stores
            </Link>
          }
        />
      </div>
    );
  }

  const bannerSrc = resolveMediaUrl(
    store.bannerUrl,
    "https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=1400&q=80"
  );

  return (
    <div>
      {/* Store Banner */}
      <div className="relative h-52 w-full overflow-hidden border-b border-[#E5E1D8] bg-[#EFECE6] sm:h-72">
        <img src={bannerSrc} alt={store.name} className="h-full w-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#171715]/45 to-transparent" />
      </div>

      {/* Store Header */}
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="-mt-12 flex flex-col gap-5 rounded-lg border border-[#E5E1D8] bg-white p-6 shadow-xs sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-4">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-md border border-[#E5E1D8] bg-[#FAF9F6]">
              {store.logoUrl ? (
                <img
                  src={resolveMediaUrl(store.logoUrl)}
                  alt={store.name}
                  className="h-full w-full object-cover"
                />
              ) : (
                <StoreIcon className="h-7 w-7 text-[#5C5B56]" />
              )}
            </div>
            <div>
              <h1 className="text-2xl font-semibold tracking-tight text-[#171715]">
                {store.name}
              </h1>
              <p className="mt-1 max-w-2xl text-sm leading-relaxed text-[#5C5B56]">
                {store.description || "Independent storefront on MERCHANT."}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-3">
            <span className="rounded bg-[#EFECE6] px-3 py-1 font-mono text-xs text-[#5C5B56]">
              {store.productCount ?? products.length} Products
            </span>
          </div>
        </div>

        {/* Store Catalog Toolbar */}
        <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-b border-[#E5E1D8] pb-4">
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative w-64">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#8C8A82]" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={`Search ${store.name}...`}
                className="w-full rounded-md border border-[#E5E1D8] bg-white py-1.5 pr-3 pl-9 text-sm focus:border-[#4D5D42] focus:outline-none"
              />
            </div>

            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              aria-label="Filter store products by category"
              className="rounded-md border border-[#E5E1D8] bg-white px-3 py-1.5 text-sm text-[#171715] focus:border-[#4D5D42] focus:outline-none"
            >
              <option value="">All Categories</option>
              {categories.map((c) => (
                <option key={c.id} value={c.slug}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <select
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            aria-label="Sort store products"
            className="rounded-md border border-[#E5E1D8] bg-white px-3 py-1.5 text-sm text-[#171715] focus:border-[#4D5D42] focus:outline-none"
          >
            <option value="newest">Newest</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
            <option value="name_asc">Name: A to Z</option>
          </select>
        </div>

        {/* Store Products */}
        <div className="py-8 pb-16">
          {productsLoading ? (
            <LoadingSpinner label="Loading store catalog..." />
          ) : products.length === 0 ? (
            <EmptyState
              title="No products in this view"
              description="Try clearing your search or category filter."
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
    </div>
  );
}
