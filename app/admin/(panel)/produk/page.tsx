import { listAdminProducts } from "@/server/queries/catalog-admin";
import { listLivePricePromos } from "@/server/queries/price-promos";
import { resolvePrice } from "@/lib/pricing";
import { ProdukTable } from "@/components/admin/produk-table";
import { SortableAdminList } from "@/components/admin/sortable-list";
import { listFeaturedAdmin } from "@/server/queries/catalog-admin";
import { reorderFeaturedAction } from "@/server/admin/actions";
import { AdminTabs } from "@/components/admin/admin-tabs";
import { resolveAdminTab } from "@/lib/admin-tabs";

const PRODUK_TABS = ["daftar", "unggulan"] as const;

export default async function AdminProducts({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string | string[] }>;
}) {
  const [products, promos, featured, sp] = await Promise.all([
    listAdminProducts(),
    listLivePricePromos(),
    listFeaturedAdmin(),
    searchParams,
  ]);
  const rows = products.map((p) => {
    const priced = resolvePrice({
      basePrice: p.basePrice,
      priceOverride: null,
      productCompare: p.comparePrice,
      variantCompare: null,
      productId: p.id,
      categoryId: p.categoryId,
      promos,
    });
    return {
      id: p.id,
      name: p.name,
      category: p.category,
      status: p.status,
      saleType: p.saleType,
      price: priced.price,
      comparePrice: priced.comparePrice,
      discountPercent: priced.discountPercent,
      promoLabel: priced.activePromo ? priced.activePromo.badgeLabel || priced.activePromo.name : null,
      imageUrl: p.imageUrl,
    };
  });
  const tab = resolveAdminTab(sp.tab, PRODUK_TABS);
  return (
    <div className="space-y-4">
      <h1 className="text-xl font-extrabold text-gray-900">Produk</h1>
      <AdminTabs
        ariaLabel="Bagian produk"
        activeId={tab}
        defaultTabId={PRODUK_TABS[0]}
        tabs={[
          {
            id: "daftar",
            label: "Daftar produk",
            count: rows.length,
            content: <ProdukTable rows={rows} />,
          },
          {
            id: "unggulan",
            label: "Urutan unggulan",
            count: featured.length,
            content: (
              <section className="rounded-theme border border-gray-100 bg-white p-4 shadow-xs">
                <h2 className="mb-2 font-bold text-gray-900">Urutan produk unggulan di beranda</h2>
                {featured.length > 0 ? (
                  <SortableAdminList
                    items={featured.map((f) => ({ id: f.id, label: f.name }))}
                    persist={reorderFeaturedAction}
                  />
                ) : (
                  <p className="text-sm text-gray-500">Belum ada produk unggulan.</p>
                )}
              </section>
            ),
          },
        ]}
      />
    </div>
  );
}
