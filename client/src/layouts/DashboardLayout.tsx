import {
  Box,
  ExternalLink,
  LayoutDashboard,
  LogOut,
  Menu,
  ShieldCheck,
  ShoppingCart,
  Store,
  X,
} from "lucide-react";
import { useState } from "react";
import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import { useToast } from "../hooks/useToast";

const NAV_ITEMS = [
  { to: "/owner", label: "Overview", icon: LayoutDashboard, end: true },
  { to: "/owner/stores", label: "Stores", icon: Store, end: false },
  { to: "/owner/products", label: "Products", icon: Box, end: false },
  { to: "/owner/orders", label: "Orders", icon: ShoppingCart, end: false },
  { to: "/owner/payments", label: "Payment Verification", icon: ShieldCheck, end: false },
];

export function DashboardLayout() {
  const { user, logout } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  async function handleLogout() {
    await logout();
    showToast("Signed out", "info");
    navigate("/login");
  }

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between bg-white px-4 py-5">
      <div>
        <div className="flex items-center justify-between px-2">
          <Link
            to="/owner"
            className="flex items-center gap-2 text-sm font-bold tracking-[0.14em] text-[#171715] uppercase"
          >
            <span className="inline-block h-2.5 w-2.5 rounded-xs bg-[#4D5D42]" />
            MERCHANT
          </Link>
          <span className="rounded bg-[#EBF0E6] px-1.5 py-0.5 font-mono text-[10px] font-medium text-[#3B4832]">
            STUDIO
          </span>
        </div>

        <nav className="mt-7 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-2.5 rounded-md px-3 py-2 text-sm font-medium transition-colors ${
                    isActive
                      ? "bg-[#EBF0E6] text-[#3B4832]"
                      : "text-[#5C5B56] hover:bg-[#F7F6F2] hover:text-[#171715]"
                  }`
                }
              >
                <Icon className="h-4 w-4 shrink-0" />
                {item.label}
              </NavLink>
            );
          })}
        </nav>

        <div className="mt-6 border-t border-[#E5E1D8] pt-5">
          <Link
            to="/"
            className="flex items-center justify-between rounded-md border border-[#E5E1D8] bg-[#FAF9F6] px-3 py-2 text-xs font-medium text-[#5C5B56] hover:border-[#C9C3B6] hover:text-[#171715]"
          >
            <span>Browse Marketplace</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>

      <div className="border-t border-[#E5E1D8] pt-4">
        <div className="px-2">
          <p className="truncate text-sm font-medium text-[#171715]">{user?.fullName}</p>
          <p className="truncate text-xs text-[#8C8A82]">{user?.email}</p>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="mt-3 flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-xs font-medium text-[#5C5B56] hover:bg-red-50 hover:text-red-700"
        >
          <LogOut className="h-3.5 w-3.5" />
          Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#F7F6F2] text-[#171715]">
      <aside className="hidden w-60 shrink-0 border-r border-[#E5E1D8] lg:block">
        <div className="sticky top-0 h-screen">{sidebarContent}</div>
      </aside>

      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-[#171715]/30 backdrop-blur-xs"
            onClick={() => setSidebarOpen(false)}
          />
          <div className="relative z-10 w-64 border-r border-[#E5E1D8] bg-white">
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              className="absolute top-4 right-3 rounded p-1 text-[#5C5B56]"
              aria-label="Close navigation"
            >
              <X className="h-4 w-4" />
            </button>
            {sidebarContent}
          </div>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-14 items-center justify-between border-b border-[#E5E1D8] bg-white px-4 lg:hidden">
          <button
            type="button"
            onClick={() => setSidebarOpen(true)}
            className="inline-flex items-center gap-2 rounded-md border border-[#E5E1D8] px-2.5 py-1.5 text-xs font-medium"
          >
            <Menu className="h-4 w-4" />
            Menu
          </button>
          <span className="font-mono text-xs font-semibold tracking-widest uppercase">
            MERCHANT STUDIO
          </span>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-7 sm:px-6 lg:px-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
