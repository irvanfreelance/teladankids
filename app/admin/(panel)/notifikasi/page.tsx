import { listNoticeLogs, listTemplates } from "@/server/queries/notifications";
import { NoticeAdmin } from "@/components/admin/notice-table";
import { resolveAdminTab } from "@/lib/admin-tabs";

const NOTICE_TABS = ["template", "log"] as const;

export default async function NoticeAdminPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string | string[] }>;
}) {
  const [templates, logs, sp] = await Promise.all([listTemplates(), listNoticeLogs(200), searchParams]);
  return <NoticeAdmin templates={templates} logs={logs} tab={resolveAdminTab(sp.tab, NOTICE_TABS)} />;
}
