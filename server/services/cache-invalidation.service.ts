import "server-only";
import { revalidatePath, revalidateTag } from "next/cache";
import { invalidate } from "@/server/integrations/redis";
import { invalidateStorefrontCache, type StorefrontInvalidationOptions } from "@/lib/storefront-cache";

/** Invalidasi katalog toko: Redis products:* plus revalidate layout. Aman di action, route, dan webhook. */
export async function invalidateStorefront(options: StorefrontInvalidationOptions = {}): Promise<void> {
  await invalidateStorefrontCache(
    {
      invalidate,
      revalidatePath: (path, type) => {
        revalidatePath(path, type);
      },
      revalidateTag: (tag, profile) => {
        revalidateTag(tag, profile);
      },
    },
    options,
  );
}

export async function invalidatePaymentCatalog(): Promise<void> {
  await invalidateStorefront({ payment: true });
}
