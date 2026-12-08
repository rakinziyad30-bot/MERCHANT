import { Link } from "react-router-dom";

const CURRENT_YEAR = new Date().getFullYear();

export function Footer() {
  return (
    <footer className="border-t border-[#E5E1D8] bg-[#EFECE6]/70">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-4">
          <div className="md:col-span-2">
            <Link
              to="/"
              className="inline-flex items-center gap-2 text-base font-bold tracking-[0.14em] text-[#171715] uppercase"
            >
              <span className="inline-block h-2 w-2 rounded-xs bg-[#4D5D42]" />
              MERCHANT
            </Link>
            <p className="mt-3 max-w-sm text-sm leading-relaxed text-[#5C5B56]">
              A curated multi-store commerce platform connecting independent design studios
              and conscious shoppers with unified multi-store checkout.
            </p>
          </div>

          <div>
            <h4 className="font-mono text-xs font-medium tracking-wider text-[#171715] uppercase">
              Marketplace
            </h4>
            <ul className="mt-3 space-y-2 text-sm text-[#5C5B56]">
              <li>
                <Link to="/catalog" className="hover:text-[#171715]">
                  All Products
                </Link>
              </li>
              <li>
                <Link to="/stores" className="hover:text-[#171715]">
                  Independent Stores
                </Link>
              </li>
              <li>
                <Link to="/catalog?featured=true" className="hover:text-[#171715]">
                  Featured Edit
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="font-mono text-xs font-medium tracking-wider text-[#171715] uppercase">
              Accounts
            </h4>
            <ul className="mt-3 space-y-2 text-sm text-[#5C5B56]">
              <li>
                <Link to="/login" className="hover:text-[#171715]">
                  Sign In
                </Link>
              </li>
              <li>
                <Link to="/register" className="hover:text-[#171715]">
                  Open a Store / Register
                </Link>
              </li>
              <li>
                <Link to="/orders" className="hover:text-[#171715]">
                  Track Orders
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-4 border-t border-[#DFDBD0] pt-6 text-xs text-[#8C8A82] sm:flex-row sm:items-center">
          <p>© {CURRENT_YEAR} MERCHANT Platform. Multi-Store E-Commerce SaaS MVP.</p>
          <p>Simulated MVP checkout flow — no real charges are processed.</p>
        </div>
      </div>
    </footer>
  );
}
