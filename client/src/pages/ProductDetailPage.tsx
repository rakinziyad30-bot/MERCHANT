import { ArrowLeft, Check, Loader2, Minus, Plus, ShoppingBag, Store } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { EmptyState } from "../components/EmptyState";
import { LoadingSpinner } from "../components/LoadingSpinner";
import { useAuth } from "../hooks/useAuth";
import { useCart } from "../hooks/useCart";
import { useToast } from "../hooks/useToast";
import { getApiErrorMessage } from "../services/api";
import { fetchPublicProduct } from "../services/storefrontApi";
import type { Product } from "../types";
import { formatCurrency, resolveMediaUrl } from "../utils/format";

export function ProductDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const { addItem } = useCart();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [product, setProduct] = useState<Product | null>(null);
  const [selectedImage, setSelectedImage] = useState<string>("");
  const [quantity, setQuantity] = useState(1);
  const [loading, setLoading] = useState(true);
  const [adding, setAdding] = useState(false);
  const [addedFeedback, setAddedFeedback] = useState(false);

  useEffect(() => {
    if (!id) return;
    let active = true;
    setLoading(true);
    fetchPublicProduct(Number(id))
      .then((data) => {
        if (!active) return;
        setProduct(data);
        setSelectedImage(
          resolveMediaUrl(
            data.imageUrl,
            "https://images.unsplash.com/photo-1523381210434-271e8be1f52b?auto=format&fit=crop&w=900&q=80"
          )
        );
      })
      .catch(() => {
        if (active) setProduct(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id]);

  if (loading) {
    return <LoadingSpinner fullPage label="Loading product..." />;
  }

  if (!product) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16">
        <EmptyState
          title="Product not found"
          description="This item may be out of catalog or currently unavailable."
          action={
            <Link
              to="/catalog"
              className="rounded-md bg-[#171715] px-4 py-2 text-sm font-medium text-white"
            >
              Return to Catalog
            </Link>
          }
        />
      </div>
    );
  }

  const images = Array.from(
    new Set(
      [product.imageUrl, ...(product.galleryUrls || [])]
        .filter((u): u is string => Boolean(u))
        .map((u) => resolveMediaUrl(u))
    )
  );
  if (images.length === 0) {
    images.push(
      "https://images.unsplash.com/photo-1523381210434-271e8be1f52b?auto=format&fit=crop&w=900&q=80"
    );
  }

  async function handleAddToCart() {
    if (!product) return;

    if (!user) {
      showToast("Sign in required", "info", "Please sign in as a Customer to add to cart.");
      navigate("/login", { state: { from: `/products/${product.id}` } });
      return;
    }

    if (user.role !== "CUSTOMER") {
      showToast("Customer account required", "info", "Owner accounts cannot place orders.");
      return;
    }

    setAdding(true);
    try {
      await addItem(product.id, quantity);
      setAddedFeedback(true);
      showToast("Added to cart", "success", `${quantity} × ${product.name}`);
      window.setTimeout(() => setAddedFeedback(false), 1800);
    } catch (err) {
      showToast("Could not add to cart", "error", getApiErrorMessage(err));
    } finally {
      setAdding(false);
    }
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <Link
        to="/catalog"
        className="inline-flex items-center gap-1.5 text-xs font-medium text-[#5C5B56] hover:text-[#171715]"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to catalog
      </Link>

      <div className="mt-6 grid grid-cols-1 gap-10 lg:grid-cols-12">
        {/* Image Gallery */}
        <div className="lg:col-span-7">
          <div className="aspect-[4/5] w-full overflow-hidden rounded-lg border border-[#E5E1D8] bg-[#EFECE6]">
            <img
              src={selectedImage || images[0]}
              alt={product.name}
              className="h-full w-full object-cover"
            />
          </div>
          {images.length > 1 && (
            <div className="mt-3 flex gap-3 overflow-x-auto">
              {images.map((img, idx) => (
                <button
                  key={`${img}-${idx}`}
                  type="button"
                  onClick={() => setSelectedImage(img)}
                  className={`h-20 w-16 shrink-0 overflow-hidden rounded border transition-colors ${
                    (selectedImage || images[0]) === img
                      ? "border-[#4D5D42] ring-1 ring-[#4D5D42]"
                      : "border-[#E5E1D8]"
                  }`}
                >
                  <img src={img} alt="" className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Product Info */}
        <div className="lg:col-span-5">
          <div className="sticky top-24 space-y-6">
            <div>
              {product.category && (
                <Link
                  to={`/catalog?category=${product.category.slug}`}
                  className="font-mono text-[11px] font-medium tracking-widest text-[#4D5D42] uppercase hover:underline"
                >
                  {product.category.name}
                </Link>
              )}
              <h1 className="mt-1.5 text-3xl font-semibold tracking-tight text-[#171715]">
                {product.name}
              </h1>
              <p className="mt-3 font-mono text-2xl font-medium text-[#171715]">
                {formatCurrency(product.price)}
              </p>
            </div>

            <div className="border-t border-b border-[#E5E1D8] py-5">
              <p className="text-sm leading-relaxed text-[#5C5B56]">
                {product.description || "Crafted and fulfilled directly by an independent MERCHANT studio."}
              </p>
            </div>

            {/* Stock & Quantity */}
            <div className="space-y-4">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-[#5C5B56]">Availability</span>
                {product.stock > 0 ? (
                  <span className="font-mono font-medium text-[#3B4832]">
                    {product.stock} in stock
                  </span>
                ) : (
                  <span className="font-mono font-medium text-red-700">Out of stock</span>
                )}
              </div>

              {product.stock > 0 && (
                <div className="flex items-center gap-3">
                  <div className="inline-flex items-center rounded-md border border-[#E5E1D8] bg-white">
                    <button
                      type="button"
                      onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                      aria-label="Decrease quantity"
                      className="px-3 py-2.5 text-[#5C5B56] hover:text-[#171715]"
                    >
                      <Minus className="h-4 w-4" />
                    </button>
                    <span className="w-10 text-center font-mono text-sm font-medium">
                      {quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() => setQuantity((q) => Math.min(product.stock, q + 1))}
                      aria-label="Increase quantity"
                      className="px-3 py-2.5 text-[#5C5B56] hover:text-[#171715]"
                    >
                      <Plus className="h-4 w-4" />
                    </button>
                  </div>

                  <button
                    type="button"
                    disabled={adding}
                    onClick={handleAddToCart}
                    className="inline-flex flex-1 items-center justify-center gap-2 rounded-md bg-[#171715] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#4D5D42] disabled:opacity-60"
                  >
                    {adding ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Adding...
                      </>
                    ) : addedFeedback ? (
                      <>
                        <Check className="h-4 w-4" />
                        Added to Cart
                      </>
                    ) : (
                      <>
                        <ShoppingBag className="h-4 w-4" />
                        Add to Cart
                      </>
                    )}
                  </button>
                </div>
              )}
            </div>

            {/* Store Info Card */}
            <Link
              to={`/stores/${product.store.slug}`}
              className="flex items-center justify-between rounded-lg border border-[#E5E1D8] bg-white p-4 transition-colors hover:border-[#4D5D42]"
            >
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center overflow-hidden rounded-md border border-[#E5E1D8] bg-[#EFECE6]">
                  {product.store.logoUrl ? (
                    <img
                      src={resolveMediaUrl(product.store.logoUrl)}
                      alt={product.store.name}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <Store className="h-4 w-4 text-[#5C5B56]" />
                  )}
                </div>
                <div>
                  <p className="text-[11px] font-medium tracking-wider text-[#8C8A82] uppercase">
                    Sold & Shipped By
                  </p>
                  <p className="text-sm font-semibold text-[#171715]">{product.store.name}</p>
                </div>
              </div>
              <span className="text-xs font-medium text-[#4D5D42]">Visit Store →</span>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
