import { Download, ExternalLink, FileText, Loader2 } from "lucide-react";
import { useEffect, useState } from "react";
import { api } from "../services/api";
import type { PaymentProof } from "../types";
import { formatDateTime, formatFileSize } from "../utils/format";
import { StatusBadge } from "./StatusBadge";

export function PaymentProofViewer({ proof }: { proof: PaymentProof }) {
  const [blobUrl, setBlobUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const isPdf = proof.mimeType === "application/pdf";

  useEffect(() => {
    let active = true;
    let createdUrl: string | null = null;

    setLoading(true);
    setError(false);

    const endpoint = proof.fileUrl.startsWith("/api/")
      ? proof.fileUrl.slice(4)
      : proof.fileUrl;

    api
      .get<Blob>(endpoint, { responseType: "blob" })
      .then((res) => {
        if (!active) return;
        createdUrl = URL.createObjectURL(res.data);
        setBlobUrl(createdUrl);
      })
      .catch(() => {
        if (active) setError(true);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
      if (createdUrl) {
        URL.revokeObjectURL(createdUrl);
      }
    };
  }, [proof.id, proof.fileUrl]);

  return (
    <div className="overflow-hidden rounded-md border border-[#E5E1D8] bg-[#FAF9F6]">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E5E1D8] bg-white px-3.5 py-2.5">
        <div className="min-w-0">
          <p className="truncate text-xs font-medium text-[#171715]">
            {proof.originalFilename}
          </p>
          <p className="font-mono text-[11px] text-[#8C8A82]">
            {formatFileSize(proof.fileSize)} · Uploaded {formatDateTime(proof.uploadedAt)}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <StatusBadge status={proof.verificationStatus} />
          {blobUrl && (
            <a
              href={blobUrl}
              download={proof.originalFilename}
              className="inline-flex items-center gap-1 rounded border border-[#E5E1D8] bg-white px-2 py-1 text-[11px] font-medium text-[#171715] hover:bg-[#EFECE6]"
            >
              <Download className="h-3 w-3" />
              Save
            </a>
          )}
        </div>
      </div>

      {proof.notes && (
        <div className="border-b border-[#E5E1D8] bg-[#FAF9F6] px-3.5 py-2 text-xs text-[#5C5B56]">
          <span className="font-medium text-[#171715]">Customer note: </span>
          {proof.notes}
        </div>
      )}

      {proof.rejectionReason && (
        <div className="border-b border-red-200 bg-red-50 px-3.5 py-2 text-xs text-red-800">
          <span className="font-semibold">Rejection reason: </span>
          {proof.rejectionReason}
        </div>
      )}

      <div className="flex min-h-[180px] items-center justify-center p-3">
        {loading ? (
          <div className="flex items-center gap-2 text-xs text-[#5C5B56]">
            <Loader2 className="h-4 w-4 animate-spin text-[#4D5D42]" />
            Loading payment proof...
          </div>
        ) : error || !blobUrl ? (
          <p className="text-xs text-red-700">Unable to load payment proof preview.</p>
        ) : isPdf ? (
          <div className="flex w-full flex-col items-center gap-3 py-4">
            <FileText className="h-10 w-10 text-[#4D5D42]" />
            <p className="text-xs text-[#5C5B56]">PDF Payment Receipt</p>
            <a
              href={blobUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-md bg-[#171715] px-3.5 py-1.5 text-xs font-medium text-white hover:bg-[#4D5D42]"
            >
              Open PDF in New Tab
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>
        ) : (
          <a href={blobUrl} target="_blank" rel="noreferrer" className="block max-w-full">
            <img
              src={blobUrl}
              alt={proof.originalFilename}
              className="max-h-80 w-auto rounded border border-[#E5E1D8] object-contain"
            />
          </a>
        )}
      </div>
    </div>
  );
}
