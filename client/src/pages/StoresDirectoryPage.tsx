import { Search, Store as StoreIcon } from "lucide-react";
import { useEffect, useState } from "react";
import { EmptyState } from "../components/EmptyState";
import { LoadingSpinner } from "../components/LoadingSpinner";
import { StoreCard } from "../components/StoreCard";
import { fetchPublicStores } from "../services/storefrontApi";
import type { Store } from "../types";

export function StoresDirectoryPage() {
  const [stores, setStores] = useState<Store[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const timer = window.setTimeout(() => {
      setLoading(true);
      fetchPublicStores({ search: search.trim() || undefined, limit: 60 })
        .then((data) => {
          if (active) setStores(data);
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    }, 200);

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [search]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 border-b border-[#E5E1D8] pb-6 md:flex-row md:items-end">
        <div>
          <p className="font-mono text-[11px] tracking-widest text-[#8C8A82] uppercase">
            Directory
          </p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight text-[#171715]">
            Independent Stores
          </h1>
          <p className="mt-1 text-sm text-[#5C5B56]">
            Discover curated storefronts operating on the MERCHANT platform.
          </p>
        </div>

        <div className="relative w-full md:w-72">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#8C8A82]" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter stores by name..."
            className="w-full rounded-md border border-[#E5E1D8] bg-white py-2 pr-3 pl-9 text-sm focus:border-[#4D5D42] focus:outline-none"
          />
        </div>
      </div>

      <div className="mt-8">
        {loading ? (
          <LoadingSpinner label="Loading stores..." />
        ) : stores.length === 0 ? (
          <EmptyState
            icon={<StoreIcon className="h-5 w-5" />}
            title="No stores found"
            description="No active storefronts match your search."
          />
        ) : (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {stores.map((store) => (
              <StoreCard key={store.id} store={store} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
