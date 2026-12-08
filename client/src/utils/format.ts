import { BACKEND_ORIGIN } from "../services/api";

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format(amount);
}

export function formatDate(iso: string): string {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(new Date(iso));
}

export function formatDateTime(iso: string): string {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(iso));
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function resolveMediaUrl(url: string | null | undefined, fallback?: string): string {
  if (!url) return fallback || "";
  if (url.startsWith("http://") || url.startsWith("https://")) {
    return url;
  }
  if (url.startsWith("/uploads/")) {
    return `${BACKEND_ORIGIN}${url}`;
  }
  return fallback || url;
}

export function paymentMethodLabel(method: string | null | undefined): string {
  switch (method) {
    case "BANK_TRANSFER":
      return "Bank Transfer (Manual)";
    case "VIRTUAL_ACCOUNT":
      return "Virtual Account Transfer";
    case "EWALLET_MANUAL":
      return "E-Wallet Transfer";
    case "CARD_SIMULATED":
      return "Card (Legacy Simulated)";
    case "BANK_TRANSFER_SIMULATED":
      return "Bank Transfer (Legacy)";
    case "EWALLET_SIMULATED":
      return "Digital Wallet (Legacy)";
    default:
      return "Manual Transfer";
  }
}
