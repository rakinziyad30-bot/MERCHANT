import { Loader2 } from "lucide-react";

export function LoadingSpinner({
  label = "Loading...",
  fullPage = false,
}: {
  label?: string;
  fullPage?: boolean;
}) {
  return (
    <div
      className={`flex flex-col items-center justify-center gap-3 text-[#5C5B56] ${
        fullPage ? "min-h-[60vh]" : "py-14"
      }`}
    >
      <Loader2 className="h-5 w-5 animate-spin text-[#4D5D42]" />
      <span className="text-sm">{label}</span>
    </div>
  );
}
