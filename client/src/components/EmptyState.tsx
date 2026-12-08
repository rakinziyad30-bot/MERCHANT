import type { ReactNode } from "react";

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon?: ReactNode;
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-lg border border-[#E5E1D8] bg-white px-6 py-14 text-center">
      {icon && (
        <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-full bg-[#EFECE6] text-[#5C5B56]">
          {icon}
        </div>
      )}
      <h3 className="text-base font-semibold text-[#171715]">{title}</h3>
      <p className="mt-1.5 max-w-md text-sm text-[#5C5B56]">{description}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
