export const instant = false;
import { redirect } from "next/navigation";
import { Suspense, type ReactNode } from "react";
import { Toaster } from "sonner";
import { requireAdmin } from "@/server/auth";
import { logout } from "@/server/auth/actions";
import { FlashToast } from "@/components/admin/flash-toast";
import { AdminShell } from "./admin-shell";

export default async function PanelLayout({ children }: { children: ReactNode }) {
  const session = await requireAdmin();
  if (!session) redirect("/admin/login");
  return (
    <AdminShell logoutAction={logout.bind(null, "/admin/login")}>
      <Suspense fallback={null}>
        <FlashToast />
      </Suspense>
      {children}
      <Toaster richColors position="top-right" />
    </AdminShell>
  );
}
