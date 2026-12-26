"use client";

import { useEffect } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { ADMIN_TOASTS, type AdminToastKey } from "@/lib/admin-flash";

export function ToastFlash() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    const key = searchParams.get("toast");
    const error = searchParams.get("error");
    if (!key && !error) return;

    if (key && key in ADMIN_TOASTS) {
      toast.success(ADMIN_TOASTS[key as AdminToastKey]);
    } else if (key) {
      toast.success(key);
    }
    if (error) toast.error(error);

    const next = new URLSearchParams(searchParams.toString());
    next.delete("toast");
    next.delete("error");
    const qs = next.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  }, [pathname, router, searchParams]);

  return null;
}
