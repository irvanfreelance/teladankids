import { listAdminProducts } from "@/server/queries/catalog-admin";
import { listLivePricePromos } from "@/server/queries/price-promos";
import { resolvePrice } from "@/lib/pricing";
import { ProdukTable } from "@/components/admin/produk-table";
import { SortableAdminList } from "@/components/admin/sortable-list";
import { listFeaturedAdmin } from "@/server/queries/catalog-admin";
import { reorderFeaturedAction } from "@/server/admin/actions";

export default async function AdminProducts() {
  const [products, promos, featured] = await Promise.all([listAdminProducts(), listLivePricePromos(), listFeaturedAdmin()]);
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
  return (
    <div className="space-y-4">
      <ProdukTable rows={rows} />
      {featured.length > 0 ? (
        <section className="rounded-theme border border-gray-100 bg-white p-4 shadow-xs">
          <h2 className="mb-2 font-bold text-gray-900">Urutan produk unggulan di beranda</h2>
          <SortableAdminList
            items={featured.map((f) => ({ id: f.id, label: f.name }))}
            persist={reorderFeaturedAction}
          />
        </section>
      ) : null}
    </div>
  );
}
