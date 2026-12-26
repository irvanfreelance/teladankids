import { listAdminProducts } from "@/server/queries/catalog-admin";
import { listLivePricePromos } from "@/server/queries/price-promos";
import { resolvePrice } from "@/lib/pricing";
import { AdminPageHeader } from "@/components/admin/page-header";
import { ProductsTable } from "./products-table";

export const instant = false;

export default async function AdminProducts() {
  const [products, promos] = await Promise.all([listAdminProducts(), listLivePricePromos()]);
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
      slug: p.slug,
      category: p.category,
      status: p.status,
      saleType: p.saleType,
      poCloseAt: p.poCloseAt,
      poQuota: p.poQuota,
      poOrdered: p.poOrdered,
      price: priced.price,
      comparePrice: priced.comparePrice,
      discountPercent: priced.discountPercent,
      promoLabel: priced.activePromo ? priced.activePromo.badgeLabel || priced.activePromo.name : null,
    };
  });

  return (
    <div className="space-y-4">
      <AdminPageHeader
        title="Produk"
        description="Kelola katalog, harga coret, dan status tayang."
        actionHref="/admin/produk/baru"
        actionLabel="+ Tambah produk"
      />
      <ProductsTable rows={rows} />
    </div>
  );
}
