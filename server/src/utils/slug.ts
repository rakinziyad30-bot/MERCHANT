import crypto from "node:crypto";

export function slugify(input: string): string {
  const base = input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");

  return base || "item";
}

export function withRandomSuffix(baseSlug: string): string {
  const suffix = crypto.randomBytes(2).toString("hex");
  return `${baseSlug}-${suffix}`;
}
