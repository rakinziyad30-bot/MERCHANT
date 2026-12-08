import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Clock,
  Copy,
  FileUp,
  History,
  Loader2,
  ShieldAlert,
  Store,
  Upload,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { EmptyState } from "../components/EmptyState";
import { LoadingSpinner } from "../components/LoadingSpinner";
import { PaymentProofViewer } from "../components/PaymentProofViewer";
import { StatusBadge } from "../components/StatusBadge";
import { useToast } from "../hooks/useToast";
import { getApiErrorMessage } from "../services/api";
import { fetchOrderPayment, submitPaymentProof } from "../services/orderApi";
import type { CustomerPaymentDetail } from "../types";
import {
  formatCurrency,
  formatDateTime,
  formatFileSize,
  paymentMethodLabel,
} from "../utils/format";

const ACCEPTED_MIME_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
  "application/pdf",
]);
const MAX_PROOF_SIZE_BYTES = 5 * 1024 * 1024;

export function PaymentDetailPage() {
  const { orderId } = useParams<{ orderId: string }>();
  const { showToast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [payment, setPayment] = useState<CustomerPaymentDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [notes, setNotes] = useState("");
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  useEffect(() => {
    if (!orderId) return;
    let active = true;
    setLoading(true);
    fetchOrderPayment(Number(orderId))
      .then((data) => {
        if (active) setPayment(data);
      })
      .catch(() => {
        if (active) setPayment(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [orderId]);

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    setUploadError(null);
    const file = e.target.files?.[0];
    if (!file) {
      setSelectedFile(null);
      return;
    }
    if (!ACCEPTED_MIME_TYPES.has(file.type)) {
      setUploadError("Unsupported format. Please select JPG, JPEG, PNG, WEBP, or PDF.");
      setSelectedFile(null);
      return;
    }
    if (file.size > MAX_PROOF_SIZE_BYTES) {
      setUploadError("File exceeds the 5 MB maximum upload limit.");
      setSelectedFile(null);
      return;
    }
    setSelectedFile(file);
  }

  async function handleSubmitProof(e: React.FormEvent) {
    e.preventDefault();
    if (!orderId || !selectedFile) {
      setUploadError("Please choose a payment proof file before submitting.");
      return;
    }

    setUploadError(null);
    setUploading(true);
    try {
      const updated = await submitPaymentProof(Number(orderId), selectedFile, notes);
      setPayment(updated);
      setSelectedFile(null);
      setNotes("");
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
      showToast(
        "Payment proof submitted",
        "success",
        "Your payment is now awaiting owner verification."
      );
    } catch (err) {
      const msg = getApiErrorMessage(err, "Failed to submit payment proof.");
      setUploadError(msg);
      showToast("Submission failed", "error", msg);
    } finally {
      setUploading(false);
    }
  }

  function handleCopy(text: string, label: string) {
    navigator.clipboard?.writeText(text);
    showToast(`${label} copied`, "info");
  }

  if (loading) {
    return <LoadingSpinner fullPage label="Loading payment details..." />;
  }

  if (!payment) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16">
        <EmptyState
          title="Payment record not found"
          description="We could not locate a payment record for this order."
          action={
            <Link
              to="/orders"
              className="rounded-md bg-[#171715] px-4 py-2 text-sm font-medium text-white"
            >
              Back to My Orders
            </Link>
          }
        />
      </div>
    );
  }

  const canSubmitProof = payment.status === "PENDING" || payment.status === "REJECTED";

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to={`/orders/${payment.orderId}`}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#5C5B56] hover:text-[#171715]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Order {payment.orderNumber}
        </Link>
        <Link
          to="/orders"
          className="text-xs font-medium text-[#4D5D42] hover:underline"
        >
          All Orders →
        </Link>
      </div>

      {/* Header Card */}
      <div className="mt-5 flex flex-col justify-between gap-5 rounded-lg border border-[#E5E1D8] bg-white p-6 sm:flex-row sm:items-center">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="font-mono text-xs font-medium text-[#8C8A82]">
              ORDER {payment.orderNumber}
            </span>
            <StatusBadge status={payment.status} />
          </div>
          <h1 className="mt-1.5 font-mono text-xl font-semibold text-[#171715]">
            {payment.paymentReference}
          </h1>
          <p className="mt-1 text-xs text-[#5C5B56]">
            {paymentMethodLabel(payment.paymentMethod)}
            {payment.expiresAt && payment.status === "PENDING"
              ? ` · Expires ${formatDateTime(payment.expiresAt)}`
              : payment.submittedAt
                ? ` · Submitted ${formatDateTime(payment.submittedAt)}`
                : ""}
          </p>
        </div>

        <div className="text-left sm:text-right">
          <span className="block text-xs text-[#8C8A82]">Total Amount</span>
          <span className="font-mono text-2xl font-semibold text-[#171715]">
            {formatCurrency(payment.amount)}
          </span>
        </div>
      </div>

      {/* Status Banners */}
      {payment.status === "VERIFYING" && (
        <div className="mt-5 flex items-start gap-3 rounded-lg border border-sky-200 bg-sky-50 px-5 py-4 text-sm text-sky-900">
          <Clock className="mt-0.5 h-5 w-5 shrink-0 text-sky-700" />
          <div>
            <p className="font-semibold">Waiting for Owner Verification</p>
            <p className="mt-0.5 text-xs leading-relaxed text-sky-800">
              Your payment proof was submitted on{" "}
              {payment.submittedAt ? formatDateTime(payment.submittedAt) : "—"}. Each store
              owner in this order will review the receipt before fulfillment begins.
            </p>
          </div>
        </div>
      )}

      {payment.status === "REJECTED" && (
        <div className="mt-5 flex items-start gap-3 rounded-lg border border-red-200 bg-red-50 px-5 py-4 text-sm text-red-900">
          <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-red-700" />
          <div>
            <p className="font-semibold">Payment Proof Rejected</p>
            <p className="mt-1 text-xs text-red-800">
              <span className="font-semibold">Reason: </span>
              {payment.rejectionReason ||
                "The store owner could not verify your previous transfer receipt."}
            </p>
            <p className="mt-1 text-xs text-red-800">
              Please upload a new valid payment proof below to restart verification.
            </p>
          </div>
        </div>
      )}

      {payment.status === "PAID" && (
        <div className="mt-5 flex items-start gap-3 rounded-lg border border-emerald-200 bg-emerald-50 px-5 py-4 text-sm text-emerald-900">
          <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700" />
          <div>
            <p className="font-semibold">Payment Verified & Confirmed</p>
            <p className="mt-0.5 text-xs text-emerald-800">
              Verified on {payment.verifiedAt ? formatDateTime(payment.verifiedAt) : "—"}.
              Order fulfillment status is currently{" "}
              <span className="font-mono font-semibold">{payment.orderStatus}</span>.
            </p>
          </div>
        </div>
      )}

      {payment.status === "EXPIRED" && (
        <div className="mt-5 flex items-start gap-3 rounded-lg border border-stone-300 bg-stone-100 px-5 py-4 text-sm text-stone-800">
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-stone-600" />
          <div>
            <p className="font-semibold">Payment Window Expired</p>
            <p className="mt-0.5 text-xs text-stone-600">
              This payment expired on{" "}
              {payment.expiresAt ? formatDateTime(payment.expiresAt) : "—"} before proof was
              uploaded.
            </p>
          </div>
        </div>
      )}

      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Left column: Payment Instructions & Upload */}
        <div className="space-y-6 lg:col-span-7">
          {/* Payment Instructions */}
          <div className="rounded-lg border border-[#E5E1D8] bg-white p-6">
            <h2 className="text-base font-semibold text-[#171715]">Payment Instructions</h2>
            <p className="mt-1 text-xs text-[#5C5B56]">
              Transfer the exact order total using the details below before expiration.
            </p>

            <div className="mt-4 grid grid-cols-1 gap-3 rounded-md border border-[#E5E1D8] bg-[#FAF9F6] p-4 sm:grid-cols-2">
              <div>
                <span className="block text-[11px] text-[#8C8A82]">Provider / Bank</span>
                <span className="text-sm font-medium text-[#171715]">
                  {payment.instructions.bankOrProvider}
                </span>
              </div>
              <div>
                <span className="block text-[11px] text-[#8C8A82]">Account Name</span>
                <span className="text-sm font-medium text-[#171715]">
                  {payment.instructions.accountTitle}
                </span>
              </div>
              <div>
                <span className="block text-[11px] text-[#8C8A82]">Account / VA Number</span>
                <div className="mt-0.5 flex items-center gap-2">
                  <span className="font-mono text-sm font-semibold text-[#171715]">
                    {payment.instructions.accountNumber}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      handleCopy(payment.instructions.accountNumber, "Account number")
                    }
                    className="rounded border border-[#E5E1D8] bg-white p-1 text-[#5C5B56] hover:text-[#171715]"
                    title="Copy account number"
                  >
                    <Copy className="h-3 w-3" />
                  </button>
                </div>
              </div>
              <div>
                <span className="block text-[11px] text-[#8C8A82]">Payment Reference Memo</span>
                <div className="mt-0.5 flex items-center gap-2">
                  <span className="font-mono text-sm font-semibold text-[#4D5D42]">
                    {payment.instructions.memoCode}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleCopy(payment.instructions.memoCode, "Payment reference")}
                    className="rounded border border-[#E5E1D8] bg-white p-1 text-[#5C5B56] hover:text-[#171715]"
                    title="Copy payment reference"
                  >
                    <Copy className="h-3 w-3" />
                  </button>
                </div>
              </div>
            </div>

            <ol className="mt-4 list-decimal space-y-1.5 pl-5 text-xs leading-relaxed text-[#5C5B56]">
              {payment.instructions.steps.map((step, idx) => (
                <li key={idx}>{step}</li>
              ))}
            </ol>

            {payment.expiresAt && (
              <div className="mt-4 flex items-center justify-between border-t border-[#E5E1D8] pt-3 text-xs">
                <span className="text-[#5C5B56]">Payment Expiration</span>
                <span className="font-mono font-medium text-[#171715]">
                  {formatDateTime(payment.expiresAt)}
                </span>
              </div>
            )}
          </div>

          {/* Upload Payment Proof Form */}
          {canSubmitProof && (
            <form
              onSubmit={handleSubmitProof}
              className="rounded-lg border border-[#E5E1D8] bg-white p-6"
            >
              <div className="flex items-center gap-2">
                <FileUp className="h-4 w-4 text-[#4D5D42]" />
                <h2 className="text-base font-semibold text-[#171715]">
                  {payment.status === "REJECTED"
                    ? "Resubmit Payment Proof"
                    : "Upload Payment Proof"}
                </h2>
              </div>
              <p className="mt-1 text-xs text-[#5C5B56]">
                Accepted formats: JPG, JPEG, PNG, WEBP, PDF · Maximum file size: 5 MB.
              </p>

              {uploadError && (
                <div className="mt-4 flex items-start gap-2 rounded-md border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-800">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{uploadError}</span>
                </div>
              )}

              <div className="mt-4">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".jpg,.jpeg,.png,.webp,.pdf,image/jpeg,image/png,image/webp,application/pdf"
                  onChange={handleFileChange}
                  className="hidden"
                  id="payment-proof-input"
                />
                <label
                  htmlFor="payment-proof-input"
                  className="flex cursor-pointer flex-col items-center justify-center rounded-md border border-dashed border-[#C9C3B6] bg-[#FAF9F6] px-4 py-7 text-center transition-colors hover:border-[#4D5D42] hover:bg-[#EBF0E6]/30"
                >
                  <Upload className="h-6 w-6 text-[#4D5D42]" />
                  <p className="mt-2 text-sm font-medium text-[#171715]">
                    {selectedFile ? selectedFile.name : "Click to select receipt image or PDF"}
                  </p>
                  <p className="mt-1 text-xs text-[#8C8A82]">
                    {selectedFile
                      ? `${formatFileSize(selectedFile.size)} ready to upload`
                      : "JPG, JPEG, PNG, WEBP, or PDF up to 5 MB"}
                  </p>
                </label>
              </div>

              <div className="mt-4">
                <label className="block text-xs font-medium text-[#171715]">
                  Transfer note / sender account name (optional)
                </label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="e.g. Transferred from Marcus Chen checking"
                  className="mt-1 w-full rounded-md border border-[#E5E1D8] bg-[#FAF9F6] px-3 py-2 text-sm focus:border-[#4D5D42] focus:bg-white focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={uploading || !selectedFile}
                className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-md bg-[#171715] px-5 py-3 text-xs font-semibold tracking-wider text-white uppercase transition-colors hover:bg-[#4D5D42] disabled:opacity-50"
              >
                {uploading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Submitting Proof...
                  </>
                ) : (
                  "SUBMIT PAYMENT PROOF"
                )}
              </button>
            </form>
          )}

          {/* Uploaded Proof Records */}
          {payment.proofs.length > 0 && (
            <div className="space-y-3 rounded-lg border border-[#E5E1D8] bg-white p-6">
              <h2 className="text-base font-semibold text-[#171715]">
                Submitted Payment Proof ({payment.proofs.length})
              </h2>
              <div className="space-y-4">
                {payment.proofs.map((proof) => (
                  <PaymentProofViewer key={proof.id} proof={proof} />
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right column: Store Allocations & Payment Timeline */}
        <div className="space-y-6 lg:col-span-5">
          {/* Store-Level Payment Verification Breakdown */}
          <div className="rounded-lg border border-[#E5E1D8] bg-white p-6">
            <h2 className="text-base font-semibold text-[#171715]">
              Store Verification Status
            </h2>
            <p className="mt-1 text-xs text-[#5C5B56]">
              {payment.storeAllocations.length > 1
                ? "Multi-store checkout: payment is marked PAID once every store owner approves their allocation."
                : "Your payment is verified directly by the store owner."}
            </p>

            <div className="mt-4 space-y-3">
              {payment.storeAllocations.map((alloc) => (
                <div
                  key={alloc.id}
                  className="rounded-md border border-[#E5E1D8] bg-[#FAF9F6] p-3.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <Link
                      to={`/stores/${alloc.storeSlug}`}
                      className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#171715] hover:underline"
                    >
                      <Store className="h-3.5 w-3.5 text-[#4D5D42]" />
                      {alloc.storeName}
                    </Link>
                    <StatusBadge status={alloc.verificationStatus} />
                  </div>
                  <div className="mt-2 flex items-center justify-between text-xs text-[#5C5B56]">
                    <span className="font-mono">{alloc.subOrderNumber}</span>
                    <span className="font-mono font-semibold text-[#171715]">
                      {formatCurrency(alloc.allocatedAmount)}
                    </span>
                  </div>
                  <div className="mt-1.5 flex items-center justify-between text-[11px] text-[#8C8A82]">
                    <span>Fulfillment Status</span>
                    <span className="font-mono font-medium text-[#171715]">
                      {alloc.fulfillmentStatus}
                    </span>
                  </div>
                  {alloc.rejectionReason && (
                    <p className="mt-2 rounded bg-red-50 px-2.5 py-1.5 text-xs text-red-700">
                      Rejected: {alloc.rejectionReason}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Payment History Timeline */}
          <div className="rounded-lg border border-[#E5E1D8] bg-white p-6">
            <div className="flex items-center gap-2">
              <History className="h-4 w-4 text-[#4D5D42]" />
              <h2 className="text-base font-semibold text-[#171715]">Payment History</h2>
            </div>

            <div className="mt-5 space-y-5 border-l border-[#E5E1D8] pl-4">
              {payment.history.map((event) => (
                <div key={event.id} className="relative">
                  <span className="absolute top-1.5 -left-[21px] h-2.5 w-2.5 rounded-full border-2 border-white bg-[#4D5D42]" />
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm font-semibold text-[#171715]">{event.title}</p>
                    <StatusBadge status={event.status} />
                  </div>
                  <p className="mt-0.5 font-mono text-[11px] text-[#8C8A82]">
                    {formatDateTime(event.createdAt)}
                  </p>
                  {event.description && (
                    <p className="mt-1.5 text-xs leading-relaxed text-[#5C5B56]">
                      {event.description}
                    </p>
                  )}
                  {event.rejectionReason && (
                    <p className="mt-1.5 rounded border border-red-200 bg-red-50 px-2.5 py-1.5 text-xs text-red-800">
                      <span className="font-semibold">Rejection reason: </span>
                      {event.rejectionReason}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
