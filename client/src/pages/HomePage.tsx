import { ArrowRight, Search } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { EmptyState } from "../components/EmptyState";
import { LoadingSpinner } from "../components/LoadingSpinner";
import { ProductCard } from "../components/ProductCard";
import { StoreCard } from "../components/StoreCard";
import {
  fetchCategories,
  fetchPublicProducts,
  fetchPublicStores,
} from "../services/storefrontApi";
import type { Category, Product, Store } from "../types";

export function HomePage() {
  const navigate = useNavigate();
  const [heroSearch, setHeroSearch] = useState("");
  const [categories, setCategories] = useState<Category[]>([]);
  const [featuredStores, setFeaturedStores] = useState<Store[]>([]);
  const [featuredProducts, setFeaturedProducts] = useState<Product[]>([]);
  const [newArrivals, setNewArrivals] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const [cats, stores, featuredRes, arrivalsRes] = await Promise.all([
          fetchCategories(),
          fetchPublicStores({ limit: 6 }),
          fetchPublicProducts({ featured: true, limit: 4 }),
          fetchPublicProducts({ sort: "newest", limit: 8 }),
        ]);
        if (!active) return;
        setCategories(cats);
        setFeaturedStores(stores);
        setFeaturedProducts(featuredRes.items);
        setNewArrivals(arrivalsRes.items);
      } catch {
        if (active) setError("Could not load storefront data. Check API/MySQL connection.");
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, []);

  function handleHeroSearch(e: React.FormEvent) {
    e.preventDefault();
    const q = heroSearch.trim();
    navigate(q ? `/catalog?search=${encodeURIComponent(q)}` : "/catalog");
  }

  return (
    <div>
      {/* Editorial Hero */}
      <section className="border-b border-[#E5E1D8] bg-[#EFECE6]/55">
        <div className="mx-auto grid max-w-7xl grid-cols-1 gap-10 px-4 py-14 sm:px-6 lg:grid-cols-12 lg:items-center lg:px-8 lg:py-20">
          <div className="lg:col-span-7">
            <span className="inline-flex items-center gap-2 rounded border border-[#D4DFC9] bg-[#EBF0E6] px-2.5 py-1 font-mono text-[11px] font-medium tracking-wider text-[#3B4832] uppercase">
              Curated Multi-Store Commerce
            </span>
            <h1 className="mt-5 text-4xl font-semibold tracking-tight text-[#171715] sm:text-5xl lg:text-[54px] lg:leading-[1.06]">
              Independent brands. One unified checkout.
            </h1>
            <p className="mt-4 max-w-xl text-base leading-relaxed text-[#5C5B56]">
              Explore architectural apparel, living objects, footwear, and audio craft
              across independent storefronts—delivered through one seamless cart.
            </p>

            <form onSubmit={handleHeroSearch} className="mt-7 flex max-w-lg gap-2">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#8C8A82]" />
                <input
                  type="search"
                  value={heroSearch}
                  onChange={(e) => setHeroSearch(e.target.value)}
                  placeholder="Search overshirts, ceramics, footwear..."
                  className="w-full rounded-md border border-[#E5E1D8] bg-white py-2.5 pr-4 pl-10 text-sm text-[#171715] placeholder:text-[#8C8A82] focus:border-[#4D5D42] focus:outline-none"
                />
              </div>
              <button
                type="submit"
                className="rounded-md bg-[#171715] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#4D5D42]"
              >
                Search
              </button>
            </form>

            <div className="mt-6 flex flex-wrap items-center gap-4 text-sm">
              <Link
                to="/catalog"
                className="inline-flex items-center gap-1.5 font-medium text-[#171715] underline underline-offset-4 hover:text-[#4D5D42]"
              >
                Explore all products
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/stores"
                className="inline-flex items-center gap-1.5 text-[#5C5B56] hover:text-[#171715]"
              >
                Browse independent stores
              </Link>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="relative aspect-[4/3] overflow-hidden rounded-lg border border-[#E5E1D8] bg-[#E5E1D8]">
              <img
                src="https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=1200&q=80"
                alt="Curated independent flagship store"
                className="h-full w-full object-cover"
              />
              <div className="absolute right-4 bottom-4 left-4 rounded-md border border-white/25 bg-[#171715]/80 px-4 py-3 text-white backdrop-blur-sm">
                <p className="font-mono text-[10px] tracking-widest text-white/75 uppercase">
                  Multi-Tenant Architecture
                </p>
                <p className="mt-0.5 text-sm font-medium">
                  Combine items from multiple studios in a single cart and checkout once.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {loading ? (
        <LoadingSpinner label="Loading marketplace..." />
      ) : error ? (
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <EmptyState title="Unable to load storefront" description={error} />
        </div>
      ) : (
        <>
          {/* Categories */}
          {categories.length > 0 && (
            <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
              <div className="flex items-end justify-between">
                <div>
                  <p className="font-mono text-[11px] tracking-widest text-[#8C8A82] uppercase">
                    Departments
                  </p>
                  <h2 className="mt-1 text-2xl font-semibold tracking-tight text-[#171715]">
                    Shop by category
                  </h2>
                </div>
                <Link
                  to="/catalog"
                  className="text-sm font-medium text-[#5C5B56] hover:text-[#171715]"
                >
                  View all →
                </Link>
              </div>

              <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
                {categories.map((cat) => (
                  <Link
                    key={cat.id}
                    to={`/catalog?category=${cat.slug}`}
                    className="group overflow-hidden rounded-md border border-[#E5E1D8] bg-white transition-colors hover:border-[#4D5D42]"
                  >
                    <div className="aspect-[4/3] overflow-hidden bg-[#EFECE6]">
                      {cat.imageUrl && (
                        <img
                          src={cat.imageUrl}
                          alt={cat.name}
                          loading="lazy"
                          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                        />
                      )}
                    </div>
                    <div className="p-3">
                      <p className="text-sm font-medium text-[#171715]">{cat.name}</p>
                      <p className="mt-0.5 font-mono text-[11px] text-[#8C8A82]">
                        {cat.productCount} items
                      </p>
                    </div>
                  </Link>
                ))}
              </div>
            </section>
          )}

          {/* Featured Products */}
          <section className="border-t border-[#E5E1D8] bg-white/60">
            <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
              <div className="flex items-end justify-between">
                <div>
                  <p className="font-mono text-[11px] tracking-widest text-[#4D5D42] uppercase">
                    Editorial Selection
                  </p>
                  <h2 className="mt-1 text-2xl font-semibold tracking-tight text-[#171715]">
                    Featured products
                  </h2>
                </div>
                <Link
                  to="/catalog?featured=true"
                  className="text-sm font-medium text-[#5C5B56] hover:text-[#171715]"
                >
                  See featured →
                </Link>
              </div>

              {featuredProducts.length === 0 ? (
                <div className="mt-6">
                  <EmptyState
                    title="No featured products yet"
                    description="Store owners can mark standout catalog pieces as featured from Owner Studio."
                  />
                </div>
              ) : (
                <div className="mt-6 grid grid-cols-2 gap-x-5 gap-y-8 lg:grid-cols-4">
                  {featuredProducts.map((product) => (
                    <ProductCard key={product.id} product={product} />
                  ))}
                </div>
              )}
            </div>
          </section>

          {/* Featured Stores */}
          <section className="border-t border-[#E5E1D8]">
            <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
              <div className="flex items-end justify-between">
                <div>
                  <p className="font-mono text-[11px] tracking-widest text-[#8C8A82] uppercase">
                    Verified Studios
                  </p>
                  <h2 className="mt-1 text-2xl font-semibold tracking-tight text-[#171715]">
                    Featured stores
                  </h2>
                </div>
                <Link
                  to="/stores"
                  className="text-sm font-medium text-[#5C5B56] hover:text-[#171715]"
                >
                  All stores →
                </Link>
              </div>

              {featuredStores.length === 0 ? (
                <div className="mt-6">
                  <EmptyState
                    title="No active stores yet"
                    description="Register as an Owner to launch the first independent storefront."
                  />
                </div>
              ) : (
                <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-3">
                  {featuredStores.slice(0, 3).map((store) => (
                    <StoreCard key={store.id} store={store} />
                  ))}
                </div>
              )}
            </div>
          </section>

          {/* Promotional Editorial Banner */}
          <section className="mx-auto max-w-7xl px-4 py-4 sm:px-6 lg:px-8">
            <div className="flex flex-col items-start justify-between gap-6 rounded-lg border border-[#D4DFC9] bg-[#EBF0E6] p-8 md:flex-row md:items-center md:p-10">
              <div>
                <p className="font-mono text-[11px] font-medium tracking-widest text-[#3B4832] uppercase">
                  Built for Independent Merchants
                </p>
                <h3 className="mt-1.5 text-2xl font-semibold tracking-tight text-[#171715]">
                  Launch your own multi-store commerce studio in minutes.
                </h3>
                <p className="mt-2 max-w-xl text-sm text-[#5C5B56]">
                  Create multiple branded storefronts under a single Owner account, manage
                  inventory, and fulfill incoming orders in real time.
                </p>
              </div>
              <Link
                to="/register"
                className="inline-flex shrink-0 items-center gap-2 rounded-md bg-[#4D5D42] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#3B4832]"
              >
                Open a Store
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </section>

          {/* New Arrivals */}
          <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
            <div className="flex items-end justify-between">
              <div>
                <p className="font-mono text-[11px] tracking-widest text-[#8C8A82] uppercase">
                  Latest Drops
                </p>
                <h2 className="mt-1 text-2xl font-semibold tracking-tight text-[#171715]">
                  New arrivals
                </h2>
              </div>
              <Link
                to="/catalog?sort=newest"
                className="text-sm font-medium text-[#5C5B56] hover:text-[#171715]"
              >
                Browse catalog →
              </Link>
            </div>

            {newArrivals.length === 0 ? (
              <div className="mt-6">
                <EmptyState
                  title="Catalog is empty"
                  description="No active products have been published yet."
                />
              </div>
            ) : (
              <div className="mt-6 grid grid-cols-2 gap-x-5 gap-y-8 lg:grid-cols-4">
                {newArrivals.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
