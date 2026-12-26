import { Suspense } from "react";
import { ExternalLink } from "lucide-react";
import { requireActiveAffiliate } from "@/server/affiliate/guard";
import { linkStats } from "@/server/queries/affiliates";
import { listProducts } from "@/server/queries/products";
import { rp } from "@/lib/money";

async function AffiliateLinksContent() {
  const aff = await requireActiveAffiliate();
  const [links, products] = await Promise.all([
    linkStats(aff.id),
    listProducts({}),
  ]);
  const origin = process.env.APP_URL || "http://localhost:3000";

  return (
    <div className="space-y-6">
      <section>
        <h1 className="mb-3 text-xl font-extrabold">Link produk</h1>
        <ul className="space-y-2.5">
          {products.items.map((p) => {
            const url = `${origin}/produk/${p.slug}?ref=${aff.refSlug}`;
            return (
              <li key={p.id} className="flex items-center gap-3 rounded-theme bg-white p-3 shadow-2xs">
                {p.imageUrl ? (
                  <img
                    src={p.imageUrl}
                    alt={p.name}
                    className="h-14 w-14 shrink-0 rounded-theme-sm object-cover bg-gray-100"
                  />
                ) : (
                  <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-theme-sm bg-gray-100 text-[10px] text-gray-400">
                    No img
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-gray-900">{p.name}</p>
                  <p className="mt-1 truncate rounded-theme-sm bg-gray-50 px-2 py-1 font-mono text-[11px] text-gray-600">
                    {url}
                  </p>
                </div>
                <a
                  href={url}
                  target="_blank"
                  rel="noopener noreferrer"
                  title="Buka di tab baru"
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-theme-sm border border-gray-200 text-secondary transition hover:bg-secondary-soft"
                >
                  <ExternalLink className="h-4 w-4" />
                </a>
              </li>
            );
          })}
        </ul>
      </section>

      <section className="rounded-theme bg-white p-4 shadow-2xs">
        <h2 className="mb-2 font-bold">Statistik per link</h2>
        {links.length === 0 ? (
          <p className="text-xs text-gray-400">Belum ada klik pada link.</p>
        ) : (
          <ul className="divide-y divide-gray-100 text-sm">
            {links.map((l) => (
              <li key={l.landingPath} className="flex items-center justify-between gap-2 py-2">
                <span className="truncate font-mono text-xs text-gray-700">{l.landingPath}</span>
                <span className="shrink-0 text-xs text-gray-500">
                  {l.clicks} klik · {l.orders} pesanan · {rp(l.commission)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

export default function AffiliateLinksPage() {
  return (
    <Suspense fallback={<div className="rounded-theme bg-white p-6 text-center text-sm text-gray-500">Memuat...</div>}>
      <AffiliateLinksContent />
    </Suspense>
  );
}
