import { ImagePlus, Loader2, X } from "lucide-react";
import { useRef, useState } from "react";
import { useToast } from "../hooks/useToast";
import { getApiErrorMessage } from "../services/api";
import { uploadOwnerImage } from "../services/ownerApi";
import { resolveMediaUrl } from "../utils/format";

export function ImageUploadField({
  label,
  value,
  onChange,
  placeholder = "https://... or upload an image",
  aspectClass = "h-24 w-24",
}: {
  label: string;
  value: string;
  onChange: (nextUrl: string) => void;
  placeholder?: string;
  aspectClass?: string;
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const { showToast } = useToast();

  async function handleFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    try {
      const uploadedUrl = await uploadOwnerImage(file);
      onChange(uploadedUrl);
      showToast("Image uploaded", "success");
    } catch (err) {
      showToast("Upload failed", "error", getApiErrorMessage(err));
    } finally {
      setUploading(false);
      if (fileRef.current) {
        fileRef.current.value = "";
      }
    }
  }

  return (
    <div>
      <label className="block text-xs font-medium text-[#171715]">{label}</label>
      <div className="mt-1.5 flex flex-col gap-2.5 sm:flex-row sm:items-center">
        <div
          className={`relative flex shrink-0 items-center justify-center overflow-hidden rounded-md border border-[#E5E1D8] bg-[#EFECE6] ${aspectClass}`}
        >
          {value ? (
            <>
              <img
                src={resolveMediaUrl(value)}
                alt={label}
                className="h-full w-full object-cover"
              />
              <button
                type="button"
                onClick={() => onChange("")}
                title="Remove image"
                className="absolute top-1 right-1 rounded-full bg-[#171715]/80 p-1 text-white hover:bg-[#171715]"
              >
                <X className="h-3 w-3" />
              </button>
            </>
          ) : (
            <ImagePlus className="h-5 w-5 text-[#8C8A82]" />
          )}
        </div>

        <div className="flex flex-1 flex-col gap-2">
          <input
            type="text"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder={placeholder}
            className="w-full rounded-md border border-[#E5E1D8] bg-white px-3 py-2 text-sm text-[#171715] placeholder:text-[#8C8A82] focus:border-[#4D5D42] focus:outline-none"
          />
          <div className="flex items-center gap-2">
            <input
              ref={fileRef}
              type="file"
              accept="image/png,image/jpeg,image/webp,image/gif"
              onChange={handleFileSelect}
              className="hidden"
            />
            <button
              type="button"
              disabled={uploading}
              onClick={() => fileRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-md border border-[#E5E1D8] bg-[#FAF9F6] px-3 py-1.5 text-xs font-medium text-[#171715] hover:bg-[#EFECE6] disabled:opacity-50"
            >
              {uploading ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Uploading...
                </>
              ) : (
                <>
                  <ImagePlus className="h-3.5 w-3.5" />
                  Upload File
                </>
              )}
            </button>
            <span className="text-[11px] text-[#8C8A82]">PNG, JPG, WebP up to 5MB</span>
          </div>
        </div>
      </div>
    </div>
  );
}
