export function slugify(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/['’`]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 120);
}

export const REF_SLUG_RE = /^[a-z0-9][a-z0-9-]{2,29}$/;
export const normalizeRefSlug = (v: string) => v.toLowerCase().replace(/[^a-z0-9-]/g, "").slice(0, 30);
