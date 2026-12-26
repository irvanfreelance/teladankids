"use client";

import { useEffect, useRef } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { ADMIN_TOASTS } from "@/lib/admin-flash";

export function FlashToast() {
  const params = useSearchParams();
  const pathname = usePathname();
  const router = useRouter();
  const shown = useRef<string | null>(null);

  useEffect(() => {
    const key = params.get("toast");
    if (!key || shown.current === key + pathname) return;
    shown.current = key + pathname;
    const item = ADMIN_TOASTS[key];
    if (item?.type === "error") toast.error(item.message);
    else toast.success(item?.message ?? "Berhasil.");
    const next = new URLSearchParams(params.toString());
    next.delete("toast");
    const qs = next.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  }, [params, pathname, router]);

  return null;
}
