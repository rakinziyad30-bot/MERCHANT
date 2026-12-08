import {
  AlertCircle,
  ArrowRight,
  Building2,
  Clock,
  Landmark,
  Loader2,
  Store,
  Wallet,
} from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { EmptyState } from "../components/EmptyState";
import { LoadingSpinner } from "../components/LoadingSpinner";
import { useAuth } from "../hooks/useAuth";
import { useCart } from "../hooks/useCart";
import { useToast } from "../hooks/useToast";
import { getApiErrorMessage } from "../services/api";
import { checkoutOrder, fetchAddresses } from "../services/orderApi";
import type { Address, PaymentMethod } from "../types";
import { formatCurrency, resolveMediaUrl } from "../utils/format";

const PAYMENT_METHODS: Array<{
  id: PaymentMethod;
  label: string;
  description: string;
  icon: typeof Landmark;
}> = [
  {
    id: "BANK_TRANSFER",
    label: "Manual Bank Transfer",
    description: "Transfer to MERCHANT Escrow Checking and upload your transfer receipt.",
    icon: Landmark,
  },
  {
    id: "VIRTUAL_ACCOUNT",
    label: "Virtual Account Transfer",
    description: "Pay via generated Virtual Account code and submit proof for verification.",
    icon: Building2,
  },
  {
    id: "EWALLET_MANUAL",
    label: "E-Wallet Transfer",
    description: "Send funds via instant wallet transfer and upload your confirmation screenshot.",
    icon: Wallet,
  },
];

export function CheckoutPage() {
  const { user } = useAuth();
  const { cart, loading: cartLoading, refreshCart } = useCart();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [addresses, setAddresses] = useState<Address[]>([]);
  const [selectedAddressId, setSelectedAddressId] = useState<number | "NEW">("NEW");
  const [loadingAddresses, setLoadingAddresses] = useState(true);

  const [recipientName, setRecipientName] = useState(user?.fullName || "");
  const [phone, setPhone] = useState("");
  const [addressLine1, setAddressLine1] = useState("");
  const [addressLine2, setAddressLine2] = useState("");
  const [city, setCity] = useState("");
  const [province, setProvince] = useState("");
  const [postalCode, setPostalCode] = useState("");
  const [country, setCountry] = useState("United States");
  const [saveAddress, setSaveAddress] = useState(true);

  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("BANK_TRANSFER");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchAddresses()
      .then((list) => {
        setAddresses(list);
        if (list.length > 0 && list[0].id) {
          setSelectedAddressId(list[0].id);
        }
      })
      .catch(() => {})
      .finally(() => setLoadingAddresses(false));
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const payload =
        selectedAddressId !== "NEW"
          ? {
              addressId: selectedAddressId,
              paymentMethod,
              notes: notes.trim() || undefined,
            }
          : {
              shippingAddress: {
                recipientName,
                phone,
                addressLine1,
                addressLine2: addressLine2.trim() || null,
                city,
                province,
                postalCode,
                country,
              },
              saveAddress,
              paymentMethod,
              notes: notes.trim() || undefined,
            };

      const order = await checkoutOrder(payload);
      await refreshCart();
      showToast(
        "Order placed — Payment Pending",
        "success",
        `Upload your payment proof for ${order.orderNumber}.`
      );
      navigate(`/orders/${order.id}/payment`, { replace: true });
    } catch (err) {
      setError(getApiErrorMessage(err, "Checkout failed. Please review your details."));
    } finally {
      setSubmitting(false);
    }
  }

  if (cartLoading || loadingAddresses) {
    return <LoadingSpinner fullPage label="Preparing checkout..." />;
  }

  if (cart.storeGroups.length === 0) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16">
        <EmptyState
          title="No items to checkout"
          description="Your cart is currently empty. Add products before proceeding to checkout."
          action={
            <Link
              to="/catalog"
              className="rounded-md bg-[#171715] px-5 py-2.5 text-sm font-medium text-white"
            >
              Browse Products
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="border-b border-[#E5E1D8] pb-5">
        <p className="font-mono text-[11px] tracking-widest text-[#8C8A82] uppercase">
          Unified Multi-Store Checkout
        </p>
        <h1 className="mt-1 text-3xl font-semibold tracking-tight text-[#171715]">Checkout</h1>
      </div>

      {error && (
        <div className="mt-6 flex items-start gap-2.5 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-7">
          {/* Customer Info */}
          <div className="rounded-lg border border-[#E5E1D8] bg-white p-6">
            <h2 className="text-base font-semibold text-[#171715]">1. Customer Information</h2>
            <div className="mt-3 grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
              <div className="rounded-md border border-[#E5E1D8] bg-[#FAF9F6] px-3.5 py-2.5">
                <span className="block text-[11px] text-[#8C8A82]">Account Name</span>
                <span className="font-medium text-[#171715]">{user?.fullName}</span>
              </div>
              <div className="rounded-md border border-[#E5E1D8] bg-[#FAF9F6] px-3.5 py-2.5">
                <span className="block text-[11px] text-[#8C8A82]">Email</span>
                <span className="font-medium text-[#171715]">{user?.email}</span>
              </div>
            </div>
          </div>

          {/* Shipping Address */}
          <div className="rounded-lg border border-[#E5E1D8] bg-white p-6">
            <h2 className="text-base font-semibold text-[#171715]">2. Shipping Address</h2>

            {addresses.length > 0 && (
              <div className="mt-4 space-y-2.5">
                {addresses.map((addr) => (
                  <label
                    key={addr.id}
                    className={`flex cursor-pointer items-start justify-between rounded-md border p-3.5 transition-colors ${
                      selectedAddressId === addr.id
                        ? "border-[#4D5D42] bg-[#EBF0E6]/45"
                        : "border-[#E5E1D8] hover:border-[#C9C3B6]"
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <input
                        type="radio"
                        name="savedAddress"
                        checked={selectedAddressId === addr.id}
                        onChange={() => addr.id && setSelectedAddressId(addr.id)}
                        className="mt-1 accent-[#4D5D42]"
                      />
                      <div className="text-sm">
                        <p className="font-medium text-[#171715]">
                          {addr.recipientName} · {addr.phone}
                        </p>
                        <p className="mt-0.5 text-[#5C5B56]">
                          {addr.addressLine1}
                          {addr.addressLine2 ? `, ${addr.addressLine2}` : ""}
                        </p>
                        <p className="text-[#5C5B56]">
                          {addr.city}, {addr.province} {addr.postalCode}, {addr.country}
                        </p>
                      </div>
                    </div>
                  </label>
                ))}

                <label
                  className={`flex cursor-pointer items-center gap-3 rounded-md border p-3.5 text-sm font-medium transition-colors ${
                    selectedAddressId === "NEW"
                      ? "border-[#4D5D42] bg-[#EBF0E6]/45"
                      : "border-[#E5E1D8] hover:border-[#C9C3B6]"
                  }`}
                >
                  <input
                    type="radio"
                    name="savedAddress"
                    checked={selectedAddressId === "NEW"}
                    onChange={() => setSelectedAddressId("NEW")}
                    className="accent-[#4D5D42]"
                  />
                  Use a new shipping address
                </label>
              </div>
            )}

            {selectedAddressId === "NEW" && (
              <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-[#171715]">
                    Recipient full name
                  </label>
                  <input
                    type="text"
                    required
                    value={recipientName}
                    onChange={(e) => setRecipientName(e.target.value)}
                    className="mt-1 w-full rounded-md border border-[#E5E1D8] bg-[#FAF9F6] px-3 py-2 text-sm focus:border-[#4D5D42] focus:bg-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#171715]">
                    Phone number
                  </label>
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+1 555 234 5678"
                    className="mt-1 w-full rounded-md border border-[#E5E1D8] bg-[#FAF9F6] px-3 py-2 text-sm focus:border-[#4D5D42] focus:bg-white focus:outline-none"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-[#171715]">
                    Street address
                  </label>
                  <input
                    type="text"
                    required
                    value={addressLine1}
                    onChange={(e) => setAddressLine1(e.target.value)}
                    placeholder="742 Evergreen Terrace"
                    className="mt-1 w-full rounded-md border border-[#E5E1D8] bg-[#FAF9F6] px-3 py-2 text-sm focus:border-[#4D5D42] focus:bg-white focus:outline-none"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-[#171715]">
                    Apartment, suite, etc. (optional)
                  </label>
                  <input
                    type="text"
                    value={addressLine2}
                    onChange={(e) => setAddressLine2(e.target.value)}
                    className="mt-1 w-full rounded-md border border-[#E5E1D8] bg-[#FAF9F6] px-3 py-2 text-sm focus:border-[#4D5D42] focus:bg-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#171715]">City</label>
                  <input
                    type="text"
                    required
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="mt-1 w-full rounded-md border border-[#E5E1D8] bg-[#FAF9F6] px-3 py-2 text-sm focus:border-[#4D5D42] focus:bg-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#171715]">
                    State / Province
                  </label>
                  <input
                    type="text"
                    required
                    value={province}
                    onChange={(e) => setProvince(e.target.value)}
                    className="mt-1 w-full rounded-md border border-[#E5E1D8] bg-[#FAF9F6] px-3 py-2 text-sm focus:border-[#4D5D42] focus:bg-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#171715]">Postal code</label>
                  <input
                    type="text"
                    required
                    value={postalCode}
                    onChange={(e) => setPostalCode(e.target.value)}
                    className="mt-1 w-full rounded-md border border-[#E5E1D8] bg-[#FAF9F6] px-3 py-2 text-sm focus:border-[#4D5D42] focus:bg-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#171715]">Country</label>
                  <input
                    type="text"
                    required
                    value={country}
                    onChange={(e) => setCountry(e.target.value)}
                    className="mt-1 w-full rounded-md border border-[#E5E1D8] bg-[#FAF9F6] px-3 py-2 text-sm focus:border-[#4D5D42] focus:bg-white focus:outline-none"
                  />
                </div>
                <label className="flex items-center gap-2 text-xs text-[#5C5B56] sm:col-span-2">
                  <input
                    type="checkbox"
                    checked={saveAddress}
                    onChange={(e) => setSaveAddress(e.target.checked)}
                    className="accent-[#4D5D42]"
                  />
                  Save this address to my account for future orders
                </label>
              </div>
            )}
          </div>

          {/* Payment Method Selection (Manual Verification Flow) */}
          <div className="rounded-lg border border-[#E5E1D8] bg-white p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-semibold text-[#171715]">
                3. Payment Method (Manual Verification)
              </h2>
              <span className="inline-flex items-center gap-1 rounded border border-amber-200 bg-amber-50 px-2 py-0.5 font-mono text-[10px] font-medium text-amber-800">
                <Clock className="h-3 w-3" />
                24H PAYMENT WINDOW
              </span>
            </div>
            <p className="mt-1.5 text-xs text-[#5C5B56]">
              After placing your order, payment starts as{" "}
              <span className="font-mono font-semibold text-[#171715]">PENDING</span>. You will
              receive payment instructions and upload your transfer receipt for store owner
              verification.
            </p>

            <div className="mt-4 space-y-2.5">
              {PAYMENT_METHODS.map((pm) => {
                const Icon = pm.icon;
                return (
                  <label
                    key={pm.id}
                    className={`flex cursor-pointer items-start gap-3 rounded-md border p-3.5 transition-colors ${
                      paymentMethod === pm.id
                        ? "border-[#4D5D42] bg-[#EBF0E6]/45"
                        : "border-[#E5E1D8] hover:border-[#C9C3B6]"
                    }`}
                  >
                    <input
                      type="radio"
                      name="paymentMethod"
                      checked={paymentMethod === pm.id}
                      onChange={() => setPaymentMethod(pm.id)}
                      className="mt-1 accent-[#4D5D42]"
                    />
                    <Icon className="mt-0.5 h-4 w-4 shrink-0 text-[#4D5D42]" />
                    <div>
                      <p className="text-sm font-medium text-[#171715]">{pm.label}</p>
                      <p className="text-xs text-[#5C5B56]">{pm.description}</p>
                    </div>
                  </label>
                );
              })}
            </div>

            <div className="mt-4">
              <label className="block text-xs font-medium text-[#171715]">
                Order notes (optional)
              </label>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Delivery instructions for the stores..."
                className="mt-1 w-full rounded-md border border-[#E5E1D8] bg-[#FAF9F6] px-3 py-2 text-sm focus:border-[#4D5D42] focus:bg-white focus:outline-none"
              />
            </div>
          </div>
        </div>

        {/* Order Summary Grouped by Store */}
        <div className="lg:col-span-5">
          <div className="sticky top-24 rounded-lg border border-[#E5E1D8] bg-white p-6">
            <h2 className="text-base font-semibold text-[#171715]">
              Order Summary ({cart.storeCount}{" "}
              {cart.storeCount === 1 ? "Store" : "Stores"})
            </h2>

            <div className="mt-4 max-h-[24rem] space-y-4 overflow-y-auto pr-1">
              {cart.storeGroups.map((group) => (
                <div
                  key={group.store.id}
                  className="rounded-md border border-[#E5E1D8] bg-[#FAF9F6] p-3.5"
                >
                  <div className="flex items-center justify-between border-b border-[#E5E1D8] pb-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#171715]">
                      <Store className="h-3.5 w-3.5 text-[#4D5D42]" />
                      {group.store.name}
                    </span>
                    <span className="font-mono text-xs text-[#5C5B56]">
                      Ship: {formatCurrency(group.shippingEstimate)}
                    </span>
                  </div>
                  <div className="mt-2.5 space-y-2">
                    {group.items.map((item) => (
                      <div key={item.id} className="flex items-center justify-between gap-2 text-xs">
                        <div className="flex min-w-0 items-center gap-2">
                          <img
                            src={resolveMediaUrl(
                              item.imageUrl,
                              "https://images.unsplash.com/photo-1523381210434-271e8be1f52b?auto=format&fit=crop&w=200&q=80"
                            )}
                            alt={item.name}
                            className="h-8 w-8 shrink-0 rounded border border-[#E5E1D8] object-cover"
                          />
                          <span className="truncate text-[#171715]">
                            {item.quantity} × {item.name}
                          </span>
                        </div>
                        <span className="shrink-0 font-mono text-[#171715]">
                          {formatCurrency(item.lineTotal)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-5 space-y-2 border-t border-[#E5E1D8] pt-4 text-sm">
              <div className="flex justify-between text-[#5C5B56]">
                <span>Subtotal</span>
                <span className="font-mono text-[#171715]">
                  {formatCurrency(cart.grandSubtotal)}
                </span>
              </div>
              <div className="flex justify-between text-[#5C5B56]">
                <span>Shipping (per store)</span>
                <span className="font-mono text-[#171715]">
                  {formatCurrency(cart.totalShipping)}
                </span>
              </div>
              <div className="flex justify-between border-t border-[#E5E1D8] pt-3 text-base font-semibold text-[#171715]">
                <span>Total Due</span>
                <span className="font-mono">{formatCurrency(cart.grandTotal)}</span>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-md bg-[#171715] px-5 py-3 text-sm font-medium text-white transition-colors hover:bg-[#4D5D42] disabled:opacity-60"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Creating Order...
                </>
              ) : (
                <>
                  Place Order & Proceed to Payment ({formatCurrency(cart.grandTotal)})
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
