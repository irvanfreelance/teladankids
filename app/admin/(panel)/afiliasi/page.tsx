import { listAffiliates } from "@/server/queries/affiliates";
import { listPayoutsAdmin } from "@/server/queries/commissions";
import { getSettings } from "@/server/queries/settings";
import { listAllMaterials } from "@/server/queries/materials";
import { AffiliateAdmin } from "@/components/admin/affiliate-admin";
import { resolveAdminTab } from "@/lib/admin-tabs";

const AFFILIATE_TABS = ["affiliate", "pencairan", "komisi", "materi"] as const;

export default async function AdminAffiliate({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string | string[] }>;
}) {
  const [people, payouts, settings, materials, sp] = await Promise.all([
    listAffiliates(),
    listPayoutsAdmin(),
    getSettings(),
    listAllMaterials(),
    searchParams,
  ]);
  return (
    <AffiliateAdmin
      people={people}
      payouts={payouts}
      autoApprove={settings?.affiliateAutoApprove ?? false}
      materials={materials}
      tab={resolveAdminTab(sp.tab, AFFILIATE_TABS)}
    />
  );
}
