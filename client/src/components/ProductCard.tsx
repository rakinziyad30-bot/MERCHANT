import { ShoppingBag } from "lucide-react";
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import { useCart } from "../hooks/useCart";
import { useToast } from "../hooks/useToast";
import { getApiErrorMessage } from "../services/api";
import type { Product } from "../types";
import { formatCurrency, resolveMediaUrl } from "../utils/format";

export function ProductCard({ product }: { product: Product }) {
  const { user } = useAuth();
  const { addItem } = useCart();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [adding, setAdding] = useState(false);

  const imgSrc = resolveMediaUrl(
    product.imageUrl,
    "https://images.unsplash.com/photo-1523381210434-271e8be1f52b?auto=format&fit=crop&w=800&q=80"
  );

  async function handleQuickAdd(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();

    if (!user) {
      showToast("Sign in to add items", "info", "Create or log in to a Customer account.");
      navigate("/login");
      return;
    }

    if (user.role !== "CUSTOMER") {
      showToast(
        "Owner account active",
        "info",
        "Switch to a Customer account to add items to a cart."
      );
      return;
    }

    setAdding(true);
    try {
      await addItem(product.id, 1);
      showToast("Added to cart", "success", product.name);
    } catch (err) {
      showToast("Could not add item", "error", getApiErrorMessage(err));
    } finally {
      setAdding(false);
    }
  }

  return (
    <div className="group flex flex-col">
      <Link
        to={`/products/${product.id}`}
        className="relative aspect-[4/5] w-full overflow-hidden rounded-md border border-[#E5E1D8] bg-[#EFECE6]"
      >
        <img
          src={imgSrc}
          alt={product.name}
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
        />
        {product.stock === 0 && (
          <span className="absolute top-3 left-3 rounded bg-[#171715]/85 px-2.5 py-1 font-mono text-[10px] tracking-wider text-white uppercase">
            Sold Out
          </span>
        )}
        {product.stock > 0 && (
          <button
            type="button"
            disabled={adding}
            onClick={handleQuickAdd}
            className="absolute right-3 bottom-3 inline-flex items-center gap-1.5 rounded-md border border-[#E5E1D8] bg-white/95 px-3 py-1.5 text-xs font-medium text-[#171715] opacity-0 shadow-sm backdrop-blur-sm transition-opacity group-hover:opacity-100 hover:border-[#4D5D42] hover:bg-[#4D5D42] hover:text-white disabled:opacity-50"
          >
            <ShoppingBag className="h-3.5 w-3.5" />
            {adding ? "Adding..." : "Quick Add"}
          </button>
        )}
      </Link>

      <div className="mt-3 flex items-start justify-between gap-2">
        <div className="min-w-0">
          <Link
            to={`/stores/${product.store.slug}`}
            className="text-[11px] font-medium tracking-wider text-[#8C8A82] uppercase hover:text-[#4D5D42]"
          >
            {product.store.name}
          </Link>
          <Link to={`/products/${product.id}`} className="block">
            <h3 className="mt-0.5 truncate text-sm font-medium text-[#171715] group-hover:underline">
              {product.name}
            </h3>
          </Link>
        </div>
        <span className="shrink-0 font-mono text-sm font-medium text-[#171715]">
          {formatCurrency(product.price)}
        </span>
      </div>
    </div>
  );
}
