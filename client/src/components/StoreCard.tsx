import { ArrowUpRight, Store as StoreIcon } from "lucide-react";
import { Link } from "react-router-dom";
import type { Store } from "../types";
import { resolveMediaUrl } from "../utils/format";

export function StoreCard({ store }: { store: Store }) {
  const banner = resolveMediaUrl(
    store.bannerUrl,
    "https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=1000&q=80"
  );

  return (
    <Link
      to={`/stores/${store.slug}`}
      className="group flex flex-col overflow-hidden rounded-lg border border-[#E5E1D8] bg-white transition-colors hover:border-[#C9C3B6]"
    >
      <div className="relative h-36 w-full overflow-hidden bg-[#EFECE6]">
        <img
          src={banner}
          alt={store.name}
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
        />
      </div>
      <div className="relative flex flex-1 flex-col px-5 pt-4 pb-5">
        <div className="-mt-10 mb-3 flex items-end justify-between">
          <div className="flex h-12 w-12 items-center justify-center overflow-hidden rounded-md border border-[#E5E1D8] bg-white shadow-sm">
            {store.logoUrl ? (
              <img
                src={resolveMediaUrl(store.logoUrl)}
                alt={store.name}
                className="h-full w-full object-cover"
              />
            ) : (
              <StoreIcon className="h-5 w-5 text-[#5C5B56]" />
            )}
          </div>
          <span className="inline-flex items-center gap-1 rounded bg-[#EFECE6] px-2 py-0.5 font-mono text-[11px] text-[#5C5B56]">
            {store.productCount ?? 0} items
          </span>
        </div>

        <div className="flex items-center justify-between gap-2">
          <h3 className="text-base font-semibold text-[#171715]">{store.name}</h3>
          <ArrowUpRight className="h-4 w-4 text-[#8C8A82] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#171715]" />
        </div>
        <p className="mt-1.5 line-clamp-2 text-sm text-[#5C5B56]">
          {store.description || "Curated independent storefront on MERCHANT."}
        </p>
      </div>
    </Link>
  );
}
