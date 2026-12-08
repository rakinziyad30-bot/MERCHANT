const STATUS_STYLES: Record<string, string> = {
  // Catalog statuses
  ACTIVE: "bg-[#EBF0E6] text-[#3B4832] border-[#D4DFC9]",
  DRAFT: "bg-[#EFECE6] text-[#5C5B56] border-[#DFDBD0]",
  ARCHIVED: "bg-stone-100 text-stone-500 border-stone-200",

  // Payment & Verification statuses (Section 9)
  PENDING: "bg-amber-50 text-amber-800 border-amber-200",
  VERIFYING: "bg-sky-50 text-sky-800 border-sky-200",
  PAID: "bg-emerald-50 text-emerald-800 border-emerald-200",
  APPROVED: "bg-emerald-50 text-emerald-800 border-emerald-200",
  REJECTED: "bg-red-50 text-red-700 border-red-200",
  EXPIRED: "bg-stone-100 text-stone-600 border-stone-200",
  REFUNDED: "bg-[#EFECE6] text-[#5C5B56] border-[#DFDBD0]",

  // Order fulfillment statuses
  PROCESSING: "bg-sky-50 text-sky-800 border-sky-200",
  PARTIALLY_SHIPPED: "bg-indigo-50 text-indigo-800 border-indigo-200",
  SHIPPED: "bg-indigo-50 text-indigo-800 border-indigo-200",
  DELIVERED: "bg-emerald-50 text-emerald-800 border-emerald-200",
  CANCELLED: "bg-red-50 text-red-700 border-red-200",
};

export function StatusBadge({ status }: { status: string }) {
  const style =
    STATUS_STYLES[status] || "bg-[#EFECE6] text-[#5C5B56] border-[#E5E1D8]";
  const label = status.replace(/_/g, " ");

  return (
    <span
      className={`inline-flex items-center rounded border px-2 py-0.5 font-mono text-[11px] font-medium tracking-wide uppercase ${style}`}
    >
      {label}
    </span>
  );
}
