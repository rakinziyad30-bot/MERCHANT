import {
  AlertCircle,
  CheckCircle2,
  Clock,
  DollarSign,
  Eye,
  Loader2,
  Search,
  ShieldCheck,
  X,
  XCircle,
} from "lucide-react";
import { useEffect, useState } from "react";
import { EmptyState } from "../../components/EmptyState";
import { LoadingSpinner } from "../../components/LoadingSpinner";
import { PaymentProofViewer } from "../../components/PaymentProofViewer";
import { StatusBadge } from "../../components/StatusBadge";
import { useToast } from "../../hooks/useToast";
import { getApiErrorMessage } from "../../services/api";
import {
  approveOwnerPayment,
  fetchOwnerPaymentDetail,
  fetchOwnerPayments,
  fetchOwnerStores,
  rejectOwnerPayment,
} from "../../services/ownerApi";
import type {
  OwnerPaymentMetrics,
  OwnerPaymentVerificationDetail,
  OwnerPaymentVerificationSummary,
  Store,
} from "../../types";
import { formatCurrency, formatDateTime, paymentMethodLabel } from "../../utils/format";

export function OwnerPaymentsPage() {
  const { showToast } = useToast();
  const [stores, setStores] = useState<Store[]>([]);
  const [metrics, setMetrics] = useState<OwnerPaymentMetrics>({
    pendingCount: 0,
    verifyingCount: 0,
    approvedCount: 0,
    rejectedCount: 0,
    totalVerifiedAmount: 0,
  });
  const [verifications, setVerifications] = useState<OwnerPaymentVerificationSummary[]>([]);
  const [loading, setLoading] = useState(true);

  const [filterStoreId, setFilterStoreId] = useState("");
  const [filterStatus, setFilterStatus] = useState("");
  const [search, setSearch] = useState("");

  const [selected, setSelected] = useState<OwnerPaymentVerificationDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [actionBusy, setActionBusy] = useState(false);
  const [rejectMode, setRejectMode] = useState(false);
  const [rejectionReason, setRejectionReason] = useState("");

  async function refreshPayments() {
    const data = await fetchOwnerPayments({
      storeId: filterStoreId ? Number(filterStoreId) : undefined,
      status: filterStatus || undefined,
      search: search.trim() || undefined,
    });
    setMetrics(data.metrics);
    setVerifications(data.verifications);
  }

  useEffect(() => {
    let active = true;
    Promise.all([fetchOwnerStores(), fetchOwnerPayments()])
      .then(([st, data]) => {
        if (!active) return;
        setStores(st);
        setMetrics(data.metrics);
        setVerifications(data.verifications);
      })
      .catch((err) => {
        if (active) {
          showToast("Failed to load payment verifications", "error", getApiErrorMessage(err));
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (loading) return;
    const t = window.setTimeout(() => {
      refreshPayments().catch((err) => {
        showToast("Filter failed", "error", getApiErrorMessage(err));
      });
    }, 180);
    return () => window.clearTimeout(t);
  }, [filterStoreId, filterStatus, search]);

  async function openDetail(verificationId: number) {
    setDetailLoading(true);
    setRejectMode(false);
    setRejectionReason("");
    try {
      const detail = await fetchOwnerPaymentDetail(verificationId);
      setSelected(detail);
    } catch (err) {
      showToast("Failed to load payment detail", "error", getApiErrorMessage(err));
    } finally {
      setDetailLoading(false);
    }
  }

  async function handleApprove() {
    if (!selected) return;
    setActionBusy(true);
    try {
      const updated = await approveOwnerPayment(selected.id);
      setSelected(updated);
      showToast(
        "Payment approved",
        "success",
        updated.parentPaymentStatus === "PAID"
          ? `Order ${updated.orderNumber} is now PAID.`
          : `Store allocation for ${updated.store.name} approved; waiting on remaining store(s).`
      );
      await refreshPayments();
    } catch (err) {
      showToast("Approval failed", "error", getApiErrorMessage(err));
    } finally {
      setActionBusy(false);
    }
  }

  async function handleReject(e: React.FormEvent) {
    e.preventDefault();
    if (!selected) return;
    if (rejectionReason.trim().length < 3) {
      showToast("Rejection reason required", "error", "Enter at least 3 characters.");
      return;
    }
    setActionBusy(true);
    try {
      const updated = await rejectOwnerPayment(selected.id, rejectionReason.trim());
      setSelected(updated);
      setRejectMode(false);
      setRejectionReason("");
      showToast("Payment rejected", "info", "Customer will be notified to resubmit proof.");
      await refreshPayments();
    } catch (err) {
      showToast("Rejection failed", "error", getApiErrorMessage(err));
    } finally {
      setActionBusy(false);
    }
  }

  if (loading) {
    return <LoadingSpinner fullPage label="Loading payment verifications..." />;
  }

  const statCards = [
    {
      label: "Pending Verification",
      value: String(metrics.pendingCount),
      sub: `${metrics.verifyingCount} with proof uploaded`,
      icon: Clock,
    },
    {
      label: "Approved Payments",
      value: String(metrics.approvedCount),
      sub: "Verified store allocations",
      icon: CheckCircle2,
    },
    {
      label: "Rejected Payments",
      value: String(metrics.rejectedCount),
      sub: "Awaiting customer resubmission",
      icon: XCircle,
    },
    {
      label: "Total Verified Amount",
      value: formatCurrency(metrics.totalVerifiedAmount),
      sub: "Sum of approved allocations",
      icon: DollarSign,
    },
  ];

  return (
    <div className="space-y-6">
      <div className="border-b border-[#E5E1D8] pb-5">
        <p className="font-mono text-[11px] tracking-widest text-[#8C8A82] uppercase">
          Owner Studio · Finance & Compliance
        </p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight text-[#171715]">
          Payment Verification
        </h1>
        <p className="mt-1 text-sm text-[#5C5B56]">
          Review uploaded transfer receipts and verify your store&apos;s allocated payments
          before starting order fulfillment.
        </p>
      </div>

      {/* Metrics */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {statCards.map((card) => {
          const Icon = card.icon;
          return (
            <div key={card.label} className="rounded-lg border border-[#E5E1D8] bg-white p-5">
              <div className="flex items-center justify-between text-[#8C8A82]">
                <span className="text-xs font-medium">{card.label}</span>
                <Icon className="h-4 w-4 text-[#4D5D42]" />
              </div>
              <p className="mt-2.5 font-mono text-2xl font-semibold text-[#171715]">
                {card.value}
              </p>
              <p className="mt-1 text-[11px] text-[#8C8A82]">{card.sub}</p>
            </div>
          );
        })}
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#8C8A82]" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search order #, ref, customer..."
            className="w-full rounded-md border border-[#E5E1D8] bg-white py-1.5 pr-3 pl-9 text-sm focus:border-[#4D5D42] focus:outline-none"
          />
        </div>

        <select
          value={filterStoreId}
          onChange={(e) => setFilterStoreId(e.target.value)}
          className="rounded-md border border-[#E5E1D8] bg-white px-3 py-1.5 text-sm"
        >
          <option value="">All My Stores</option>
          {stores.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>

        <select
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
          className="rounded-md border border-[#E5E1D8] bg-white px-3 py-1.5 text-sm"
        >
          <option value="">All Verification Statuses</option>
          <option value="VERIFYING">Verifying (Proof Submitted)</option>
          <option value="PENDING">Pending (No Proof Yet)</option>
          <option value="APPROVED">Approved</option>
          <option value="REJECTED">Rejected</option>
        </select>
      </div>

      {/* Verification Table */}
      {verifications.length === 0 ? (
        <EmptyState
          icon={<ShieldCheck className="h-5 w-5" />}
          title="No payment submissions found"
          description="Customer orders and uploaded payment proofs for your stores will appear here."
        />
      ) : (
        <div className="overflow-hidden rounded-lg border border-[#E5E1D8] bg-white">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#E5E1D8] bg-[#FAF9F6] text-xs font-medium text-[#5C5B56]">
                <tr>
                  <th className="px-4 py-3">Order ID</th>
                  <th className="px-4 py-3">Customer</th>
                  <th className="px-4 py-3">Amount</th>
                  <th className="px-4 py-3">Submitted</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E1D8]">
                {verifications.map((item) => (
                  <tr key={item.id} className="hover:bg-[#FAF9F6]">
                    <td className="px-4 py-3">
                      <p className="font-mono text-xs font-semibold text-[#171715]">
                        {item.subOrderNumber}
                      </p>
                      <p className="mt-0.5 text-[11px] text-[#8C8A82]">
                        {item.storeName} · Ref {item.paymentReference}
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      <p className="text-xs font-medium text-[#171715]">
                        {item.customerName}
                      </p>
                      <p className="text-[11px] text-[#8C8A82]">{item.customerEmail}</p>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-mono text-xs font-semibold text-[#171715]">
                        {formatCurrency(item.allocatedAmount)}
                      </p>
                      {item.isMultiStore && (
                        <p className="text-[10px] text-[#8C8A82]">
                          of {formatCurrency(item.parentTotalAmount)} ({item.storeAllocationCount} stores)
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-3 text-xs text-[#5C5B56]">
                      {item.submittedAt ? formatDateTime(item.submittedAt) : "Not submitted"}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-col items-start gap-1">
                        <StatusBadge
                          status={
                            item.parentPaymentStatus === "EXPIRED"
                              ? "EXPIRED"
                              : item.verificationStatus
                          }
                        />
                        {item.isMultiStore && (
                          <span className="font-mono text-[10px] text-[#8C8A82]">
                            Parent: {item.parentPaymentStatus}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => openDetail(item.id)}
                        className="inline-flex items-center gap-1 rounded border border-[#E5E1D8] bg-white px-2.5 py-1.5 text-xs font-medium text-[#171715] hover:border-[#4D5D42] hover:bg-[#EBF0E6]/40"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        Review
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Payment Verification Detail Modal */}
      {(selected || detailLoading) && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#171715]/40 p-4 backdrop-blur-xs">
          <div className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-lg border border-[#E5E1D8] bg-white p-6 shadow-lg">
            {detailLoading || !selected ? (
              <LoadingSpinner label="Loading payment verification details..." />
            ) : (
              <div className="space-y-6">
                <div className="flex items-start justify-between border-b border-[#E5E1D8] pb-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs text-[#8C8A82]">
                        {selected.orderNumber}
                      </span>
                      <StatusBadge status={selected.verificationStatus} />
                      {selected.allStoreAllocations.length > 1 && (
                        <span className="rounded bg-[#EFECE6] px-2 py-0.5 font-mono text-[10px] text-[#5C5B56]">
                          MULTI-STORE ({selected.allStoreAllocations.length} STORES)
                        </span>
                      )}
                    </div>
                    <h2 className="mt-1 font-mono text-lg font-semibold text-[#171715]">
                      {selected.paymentReference}
                    </h2>
                    <p className="mt-0.5 text-xs text-[#5C5B56]">
                      Store: <span className="font-medium text-[#171715]">{selected.store.name}</span>{" "}
                      ({selected.subOrderNumber})
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => setSelected(null)}
                    className="rounded p-1 text-[#5C5B56] hover:bg-[#EFECE6]"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                {/* Key Info Grid */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="rounded-md border border-[#E5E1D8] bg-[#FAF9F6] p-4">
                    <p className="text-xs font-semibold text-[#171715]">Customer Information</p>
                    <p className="mt-1.5 text-sm font-medium text-[#171715]">
                      {selected.customer.fullName}
                    </p>
                    <p className="text-xs text-[#5C5B56]">{selected.customer.email}</p>
                    <p className="mt-2 text-xs text-[#8C8A82]">
                      Order placed: {formatDateTime(selected.orderCreatedAt)}
                    </p>
                  </div>

                  <div className="rounded-md border border-[#E5E1D8] bg-[#FAF9F6] p-4">
                    <p className="text-xs font-semibold text-[#171715]">Payment Summary</p>
                    <div className="mt-1.5 space-y-1 text-xs text-[#5C5B56]">
                      <div className="flex justify-between">
                        <span>Store Allocation:</span>
                        <span className="font-mono font-semibold text-[#171715]">
                          {formatCurrency(selected.allocatedAmount)}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span>Parent Order Total:</span>
                        <span className="font-mono text-[#171715]">
                          {formatCurrency(selected.parentTotalAmount)}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span>Method:</span>
                        <span className="text-[#171715]">
                          {paymentMethodLabel(selected.paymentMethod)}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span>Submitted:</span>
                        <span className="text-[#171715]">
                          {selected.submittedAt
                            ? formatDateTime(selected.submittedAt)
                            : "Not submitted yet"}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Multi-Store Allocation Status */}
                {selected.allStoreAllocations.length > 1 && (
                  <div className="rounded-md border border-[#E5E1D8] p-4">
                    <p className="text-xs font-semibold text-[#171715]">
                      Multi-Store Payment Allocations (Parent Status:{" "}
                      {selected.parentPaymentStatus})
                    </p>
                    <p className="mt-0.5 text-[11px] text-[#5C5B56]">
                      You can only approve or reject your own store&apos;s allocation. Parent
                      payment becomes PAID once all store allocations are approved.
                    </p>
                    <div className="mt-3 space-y-2">
                      {selected.allStoreAllocations.map((alloc) => (
                        <div
                          key={alloc.id}
                          className={`flex items-center justify-between rounded border px-3 py-2 text-xs ${
                            alloc.id === selected.id
                              ? "border-[#4D5D42] bg-[#EBF0E6]/40"
                              : "border-[#E5E1D8] bg-[#FAF9F6]"
                          }`}
                        >
                          <span className="font-medium text-[#171715]">
                            {alloc.storeName}
                            {alloc.id === selected.id ? " (Your Store)" : ""}
                          </span>
                          <div className="flex items-center gap-3">
                            <span className="font-mono text-[#171715]">
                              {formatCurrency(alloc.allocatedAmount)}
                            </span>
                            <StatusBadge status={alloc.verificationStatus} />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Uploaded Payment Proof */}
                <div>
                  <h3 className="mb-2.5 text-sm font-semibold text-[#171715]">
                    Uploaded Payment Proof
                  </h3>
                  {selected.proofs.length === 0 ? (
                    <div className="flex items-center gap-2 rounded-md border border-[#E5E1D8] bg-[#FAF9F6] px-4 py-5 text-xs text-[#5C5B56]">
                      <AlertCircle className="h-4 w-4 text-amber-700" />
                      Customer has not uploaded any payment proof yet.
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {selected.proofs.map((proof) => (
                        <PaymentProofViewer key={proof.id} proof={proof} />
                      ))}
                    </div>
                  )}
                </div>

                {/* Order Items */}
                <div className="overflow-hidden rounded-md border border-[#E5E1D8]">
                  <div className="border-b border-[#E5E1D8] bg-[#FAF9F6] px-4 py-2 text-xs font-semibold text-[#171715]">
                    Items in {selected.subOrderNumber}
                  </div>
                  <div className="divide-y divide-[#E5E1D8]">
                    {selected.items.map((item) => (
                      <div
                        key={item.id}
                        className="flex items-center justify-between px-4 py-2.5 text-xs"
                      >
                        <span className="text-[#171715]">
                          {item.quantity} × {item.productName}
                        </span>
                        <span className="font-mono text-[#171715]">
                          {formatCurrency(item.lineTotal)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Action Bar */}
                {selected.verificationStatus === "VERIFYING" &&
                  selected.parentPaymentStatus !== "EXPIRED" && (
                    <div className="border-t border-[#E5E1D8] pt-5">
                      {!rejectMode ? (
                        <div className="flex flex-wrap items-center justify-end gap-3">
                          <button
                            type="button"
                            disabled={actionBusy}
                            onClick={() => setRejectMode(true)}
                            className="inline-flex items-center gap-1.5 rounded-md border border-red-200 bg-red-50 px-4 py-2.5 text-xs font-semibold text-red-700 hover:bg-red-100 disabled:opacity-50"
                          >
                            <XCircle className="h-4 w-4" />
                            REJECT PAYMENT
                          </button>
                          <button
                            type="button"
                            disabled={actionBusy}
                            onClick={handleApprove}
                            className="inline-flex items-center gap-1.5 rounded-md bg-[#4D5D42] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#3B4832] disabled:opacity-50"
                          >
                            {actionBusy ? (
                              <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                              <CheckCircle2 className="h-4 w-4" />
                            )}
                            APPROVE PAYMENT
                          </button>
                        </div>
                      ) : (
                        <form
                          onSubmit={handleReject}
                          className="space-y-3 rounded-md border border-red-200 bg-red-50/60 p-4"
                        >
                          <label className="block text-xs font-semibold text-red-900">
                            Rejection Reason (required — visible to customer)
                          </label>
                          <textarea
                            rows={2}
                            required
                            minLength={3}
                            value={rejectionReason}
                            onChange={(e) => setRejectionReason(e.target.value)}
                            placeholder="e.g. Transfer amount does not match order total, or receipt image is blurry."
                            className="w-full rounded-md border border-red-200 bg-white px-3 py-2 text-sm text-[#171715] focus:border-red-400 focus:outline-none"
                          />
                          <div className="flex justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => setRejectMode(false)}
                              className="rounded-md border border-[#E5E1D8] bg-white px-3.5 py-2 text-xs font-medium text-[#5C5B56]"
                            >
                              Cancel
                            </button>
                            <button
                              type="submit"
                              disabled={actionBusy}
                              className="inline-flex items-center gap-1.5 rounded-md bg-red-700 px-4 py-2 text-xs font-semibold text-white hover:bg-red-800 disabled:opacity-50"
                            >
                              {actionBusy && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                              Confirm Rejection
                            </button>
                          </div>
                        </form>
                      )}
                    </div>
                  )}

                {selected.verificationStatus === "APPROVED" && (
                  <div className="flex items-center justify-between rounded-md border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-900">
                    <span>
                      Verified{selected.verifiedByName ? ` by ${selected.verifiedByName}` : ""}{" "}
                      {selected.verifiedAt ? `on ${formatDateTime(selected.verifiedAt)}` : ""}
                    </span>
                    <span className="font-mono font-semibold">
                      Fulfillment: {selected.fulfillmentStatus}
                    </span>
                  </div>
                )}

                {selected.verificationStatus === "REJECTED" && (
                  <div className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-900">
                    <span className="font-semibold">Rejected: </span>
                    {selected.rejectionReason}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
