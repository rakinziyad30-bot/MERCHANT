import { AlertCircle, CheckCircle2, Info, X } from "lucide-react";
import { useToast } from "../hooks/useToast";

export function ToastContainer() {
  const { toasts, dismissToast } = useToast();

  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="fixed bottom-5 right-5 z-50 flex w-full max-w-sm flex-col gap-2.5 px-4 sm:px-0"
    >
      {toasts.map((toast) => {
        const icon =
          toast.variant === "success" ? (
            <CheckCircle2 className="h-4 w-4 shrink-0 text-[#4D5D42]" />
          ) : toast.variant === "error" ? (
            <AlertCircle className="h-4 w-4 shrink-0 text-red-700" />
          ) : (
            <Info className="h-4 w-4 shrink-0 text-[#5C5B56]" />
          );

        const borderTone =
          toast.variant === "error"
            ? "border-red-200 bg-red-50/95"
            : "border-[#E5E1D8] bg-white/95";

        return (
          <div
            key={toast.id}
            className={`flex items-start gap-3 rounded-lg border px-4 py-3 shadow-sm backdrop-blur-sm transition-all ${borderTone}`}
          >
            <div className="mt-0.5">{icon}</div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-[#171715]">{toast.title}</p>
              {toast.description && (
                <p className="mt-0.5 text-xs text-[#5C5B56]">{toast.description}</p>
              )}
            </div>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              aria-label="Dismiss notification"
              className="rounded p-0.5 text-[#8C8A82] hover:bg-[#EFECE6] hover:text-[#171715]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
