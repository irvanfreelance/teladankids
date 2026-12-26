import { listNoticeLogs, listTemplates } from "@/server/queries/notifications";
import { NoticeAdmin } from "@/components/admin/notice-table";

export default async function NoticeAdminPage() {
  const [templates, logs] = await Promise.all([listTemplates(), listNoticeLogs(200)]);
  return <NoticeAdmin templates={templates} logs={logs} />;
}
