import {
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  Search,
  ShoppingBag,
  User as UserIcon,
  X,
} from "lucide-react";
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import { useCart } from "../hooks/useCart";
import { useToast } from "../hooks/useToast";

export function Navbar() {
  const { user, logout } = useAuth();
  const { cart } = useCart();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState("");
  const [mobileOpen, setMobileOpen] = useState(false);

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = searchQuery.trim();
    navigate(trimmed ? `/catalog?search=${encodeURIComponent(trimmed)}` : "/catalog");
    setMobileOpen(false);
  }

  async function handleLogout() {
    await logout();
    showToast("Signed out", "info");
    navigate("/");
    setMobileOpen(false);
  }

  return (
    <header className="sticky top-0 z-40 border-b border-[#E5E1D8] bg-[#F7F6F2]/95 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-8">
          <Link
            to="/"
            className="flex items-center gap-2 text-lg font-bold tracking-[0.14em] text-[#171715] uppercase"
          >
            <span className="inline-block h-2.5 w-2.5 rounded-xs bg-[#4D5D42]" />
            MERCHANT
          </Link>

          <nav className="hidden items-center gap-6 text-sm font-medium text-[#5C5B56] md:flex">
            <Link to="/catalog" className="transition-colors hover:text-[#171715]">
              Shop All
            </Link>
            <Link to="/stores" className="transition-colors hover:text-[#171715]">
              Stores
            </Link>
            <Link to="/catalog?featured=true" className="transition-colors hover:text-[#171715]">
              Featured
            </Link>
          </nav>
        </div>

        <form
          onSubmit={handleSearch}
          className="hidden max-w-sm flex-1 items-center md:flex"
        >
          <div className="relative w-full">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#8C8A82]" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search products or independent stores..."
              className="w-full rounded-md border border-[#E5E1D8] bg-white py-1.5 pr-3 pl-9 text-sm text-[#171715] placeholder:text-[#8C8A82] focus:border-[#4D5D42] focus:outline-none"
            />
          </div>
        </form>

        <div className="hidden items-center gap-3 md:flex">
          {!user ? (
            <>
              <Link
                to="/login"
                className="rounded-md px-3 py-1.5 text-sm font-medium text-[#171715] hover:bg-[#EFECE6]"
              >
                Sign In
              </Link>
              <Link
                to="/register"
                className="rounded-md bg-[#171715] px-4 py-1.5 text-sm font-medium text-white transition-colors hover:bg-[#4D5D42]"
              >
                Get Started
              </Link>
            </>
          ) : user.role === "OWNER" ? (
            <>
              <Link
                to="/owner"
                className="inline-flex items-center gap-1.5 rounded-md bg-[#4D5D42] px-3.5 py-1.5 text-sm font-medium text-white hover:bg-[#3B4832]"
              >
                <LayoutDashboard className="h-4 w-4" />
                Owner Studio
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 rounded-md border border-[#E5E1D8] bg-white px-3 py-1.5 text-sm font-medium text-[#5C5B56] hover:bg-[#EFECE6] hover:text-[#171715]"
              >
                <LogOut className="h-4 w-4" />
                Sign Out
              </button>
            </>
          ) : (
            <>
              <Link
                to="/orders"
                className="inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium text-[#5C5B56] hover:bg-[#EFECE6] hover:text-[#171715]"
              >
                <Package className="h-4 w-4" />
                Orders
              </Link>
              <Link
                to="/cart"
                className="relative inline-flex items-center gap-1.5 rounded-md border border-[#E5E1D8] bg-white px-3 py-1.5 text-sm font-medium text-[#171715] hover:border-[#4D5D42]"
              >
                <ShoppingBag className="h-4 w-4" />
                <span>Cart</span>
                {cart.totalItems > 0 && (
                  <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[#4D5D42] px-1.5 font-mono text-[11px] font-medium text-white">
                    {cart.totalItems}
                  </span>
                )}
              </Link>
              <div className="flex items-center gap-2 border-l border-[#E5E1D8] pl-3">
                <span className="inline-flex items-center gap-1 text-xs font-medium text-[#5C5B56]">
                  <UserIcon className="h-3.5 w-3.5" />
                  {user.fullName.split(" ")[0]}
                </span>
                <button
                  type="button"
                  onClick={handleLogout}
                  title="Sign Out"
                  className="rounded-md p-1.5 text-[#5C5B56] hover:bg-[#EFECE6] hover:text-[#171715]"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </div>
            </>
          )}
        </div>

        <div className="flex items-center gap-2 md:hidden">
          {user?.role === "CUSTOMER" && (
            <Link
              to="/cart"
              className="relative inline-flex items-center rounded-md border border-[#E5E1D8] bg-white p-2 text-[#171715]"
            >
              <ShoppingBag className="h-4 w-4" />
              {cart.totalItems > 0 && (
                <span className="ml-1 font-mono text-xs font-semibold text-[#4D5D42]">
                  {cart.totalItems}
                </span>
              )}
            </Link>
          )}
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label="Toggle menu"
            className="rounded-md border border-[#E5E1D8] bg-white p-2 text-[#171715]"
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="border-t border-[#E5E1D8] bg-white px-4 py-4 md:hidden">
          <form onSubmit={handleSearch} className="mb-4">
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#8C8A82]" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search products or stores..."
                className="w-full rounded-md border border-[#E5E1D8] bg-[#FAF9F6] py-2 pr-3 pl-9 text-sm"
              />
            </div>
          </form>
          <div className="flex flex-col gap-2 text-sm font-medium">
            <Link to="/catalog" onClick={() => setMobileOpen(false)} className="py-1.5">
              Shop All
            </Link>
            <Link to="/stores" onClick={() => setMobileOpen(false)} className="py-1.5">
              Stores
            </Link>
            {!user ? (
              <>
                <Link to="/login" onClick={() => setMobileOpen(false)} className="py-1.5">
                  Sign In
                </Link>
                <Link
                  to="/register"
                  onClick={() => setMobileOpen(false)}
                  className="mt-1 rounded-md bg-[#171715] py-2 text-center text-white"
                >
                  Create Account
                </Link>
              </>
            ) : user.role === "OWNER" ? (
              <>
                <Link to="/owner" onClick={() => setMobileOpen(false)} className="py-1.5 text-[#4D5D42]">
                  Owner Studio
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="py-1.5 text-left text-red-700"
                >
                  Sign Out
                </button>
              </>
            ) : (
              <>
                <Link to="/orders" onClick={() => setMobileOpen(false)} className="py-1.5">
                  Order History
                </Link>
                <Link to="/cart" onClick={() => setMobileOpen(false)} className="py-1.5">
                  Shopping Cart ({cart.totalItems})
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="py-1.5 text-left text-red-700"
                >
                  Sign Out
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
