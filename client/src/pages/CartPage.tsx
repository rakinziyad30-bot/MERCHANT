import { ArrowRight, Minus, Plus, ShoppingBag, Store, Trash2 } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";
import { EmptyState } from "../components/EmptyState";
import { LoadingSpinner } from "../components/LoadingSpinner";
import { useCart } from "../hooks/useCart";
import { useToast } from "../hooks/useToast";
import { getApiErrorMessage } from "../services/api";
import { formatCurrency, resolveMediaUrl } from "../utils/format";

export function CartPage() {
  const { cart, loading, updateItem, removeItem, clearAll } = useCart();
  const { showToast } = useToast();
  const [busyId, setBusyId] = useState<number | null>(null);

  async function handleQuantity(itemId: number, nextQty: number) {
    setBusyId(itemId);
    try {
      await updateItem(itemId, nextQty);
    } catch (err) {
      showToast("Could not update quantity", "error", getApiErrorMessage(err));
    } finally {
      setBusyId(null);
    }
  }

  async function handleRemove(itemId: number) {
    setBusyId(itemId);
    try {
      await removeItem(itemId);
      showToast("Item removed from cart", "info");
    } catch (err) {
      showToast("Could not remove item", "error", getApiErrorMessage(err));
    } finally {
      setBusyId(null);
    }
  }

  if (loading && cart.storeGroups.length === 0) {
    return <LoadingSpinner fullPage label="Loading your shopping cart..." />;
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex items-end justify-between border-b border-[#E5E1D8] pb-5">
        <div>
          <p className="font-mono text-[11px] tracking-widest text-[#8C8A82] uppercase">
            Multi-Store Cart
          </p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight text-[#171715]">
            Shopping Cart
          </h1>
          <p className="mt-1 text-sm text-[#5C5B56]">
            {cart.totalItems} {cart.totalItems === 1 ? "item" : "items"} across{" "}
            {cart.storeCount} {cart.storeCount === 1 ? "store" : "stores"}
          </p>
        </div>

        {cart.storeGroups.length > 0 && (
          <button
            type="button"
            onClick={() => clearAll()}
            className="text-xs font-medium text-[#5C5B56] underline underline-offset-4 hover:text-red-700"
          >
            Clear cart
          </button>
        )}
      </div>

      {cart.storeGroups.length === 0 ? (
        <div className="mt-10">
          <EmptyState
            icon={<ShoppingBag className="h-5 w-5" />}
            title="Your cart is empty"
            description="Browse independent storefronts and add products from multiple stores into one unified cart."
            action={
              <Link
                to="/catalog"
                className="inline-flex items-center gap-2 rounded-md bg-[#171715] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#4D5D42]"
              >
                Explore Products
                <ArrowRight className="h-4 w-4" />
              </Link>
            }
          />
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-8">
            {cart.storeGroups.map((group) => (
              <div
                key={group.store.id}
                className="overflow-hidden rounded-lg border border-[#E5E1D8] bg-white"
              >
                <div className="flex items-center justify-between border-b border-[#E5E1D8] bg-[#FAF9F6] px-5 py-3.5">
                  <Link
                    to={`/stores/${group.store.slug}`}
                    className="flex items-center gap-2.5 text-sm font-semibold text-[#171715] hover:text-[#4D5D42]"
                  >
                    <Store className="h-4 w-4 text-[#4D5D42]" />
                    {group.store.name}
                  </Link>
                  <span className="font-mono text-xs text-[#5C5B56]">
                    {group.shippingEstimate === 0
                      ? "Free store shipping unlocked"
                      : `Est. shipping: ${formatCurrency(group.shippingEstimate)} (free over ${formatCurrency(
                          cart.freeShippingThreshold
                        )})`}
                  </span>
                </div>

                <div className="divide-y divide-[#E5E1D8]">
                  {group.items.map((item) => (
                    <div
                      key={item.id}
                      className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="flex items-center gap-4">
                        <Link
                          to={`/products/${item.productId}`}
                          className="h-20 w-16 shrink-0 overflow-hidden rounded border border-[#E5E1D8] bg-[#EFECE6]"
                        >
                          <img
                            src={resolveMediaUrl(
                              item.imageUrl,
                              "https://images.unsplash.com/photo-1523381210434-271e8be1f52b?auto=format&fit=crop&w=400&q=80"
                            )}
                            alt={item.name}
                            className="h-full w-full object-cover"
                          />
                        </Link>
                        <div>
                          <Link
                            to={`/products/${item.productId}`}
                            className="text-sm font-medium text-[#171715] hover:underline"
                          >
                            {item.name}
                          </Link>
                          <p className="mt-0.5 font-mono text-xs text-[#5C5B56]">
                            {formatCurrency(item.price)} each
                          </p>
                          {!item.isAvailable && (
                            <p className="mt-1 text-xs font-medium text-red-700">
                              Insufficient stock ({item.stock} left) or unavailable
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-5 sm:justify-end">
                        <div className="inline-flex items-center rounded-md border border-[#E5E1D8] bg-[#FAF9F6]">
                          <button
                            type="button"
                            disabled={busyId === item.id}
                            onClick={() => handleQuantity(item.id, item.quantity - 1)}
                            aria-label="Decrease quantity"
                            className="px-2.5 py-1.5 text-[#5C5B56] hover:text-[#171715] disabled:opacity-40"
                          >
                            <Minus className="h-3.5 w-3.5" />
                          </button>
                          <span className="w-8 text-center font-mono text-xs font-medium">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            disabled={busyId === item.id || item.quantity >= item.stock}
                            onClick={() => handleQuantity(item.id, item.quantity + 1)}
                            aria-label="Increase quantity"
                            className="px-2.5 py-1.5 text-[#5C5B56] hover:text-[#171715] disabled:opacity-40"
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                        </div>

                        <span className="w-20 text-right font-mono text-sm font-medium text-[#171715]">
                          {formatCurrency(item.lineTotal)}
                        </span>

                        <button
                          type="button"
                          disabled={busyId === item.id}
                          onClick={() => handleRemove(item.id)}
                          aria-label={`Remove ${item.name}`}
                          className="rounded p-1.5 text-[#8C8A82] hover:bg-red-50 hover:text-red-700"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="flex items-center justify-between border-t border-[#E5E1D8] bg-[#FAF9F6] px-5 py-3 text-xs">
                  <span className="text-[#5C5B56]">Store Subtotal</span>
                  <span className="font-mono font-semibold text-[#171715]">
                    {formatCurrency(group.subtotal)}
                  </span>
                </div>
              </div>
            ))}
          </div>

          {/* Order Summary Sidebar */}
          <div className="lg:col-span-4">
            <div className="sticky top-24 rounded-lg border border-[#E5E1D8] bg-white p-6">
              <h2 className="text-base font-semibold text-[#171715]">Cart Summary</h2>
              <div className="mt-4 space-y-2.5 border-b border-[#E5E1D8] pb-4 text-sm">
                <div className="flex justify-between text-[#5C5B56]">
                  <span>Items subtotal ({cart.totalItems})</span>
                  <span className="font-mono text-[#171715]">
                    {formatCurrency(cart.grandSubtotal)}
                  </span>
                </div>
                <div className="flex justify-between text-[#5C5B56]">
                  <span>Estimated shipping ({cart.storeCount} store groups)</span>
                  <span className="font-mono text-[#171715]">
                    {formatCurrency(cart.totalShipping)}
                  </span>
                </div>
              </div>

              <div className="mt-4 flex items-center justify-between">
                <span className="text-sm font-semibold text-[#171715]">Estimated Total</span>
                <span className="font-mono text-xl font-semibold text-[#171715]">
                  {formatCurrency(cart.grandTotal)}
                </span>
              </div>

              <Link
                to="/checkout"
                className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-md bg-[#171715] px-5 py-3 text-sm font-medium text-white transition-colors hover:bg-[#4D5D42]"
              >
                Proceed to Checkout
                <ArrowRight className="h-4 w-4" />
              </Link>

              <p className="mt-3 text-center text-[11px] text-[#8C8A82]">
                Free shipping per store on subtotals of {formatCurrency(cart.freeShippingThreshold)} or more.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
