import "server-only";
import { cookies } from "next/headers";
import { isNoOngkirFlag, NO_ONGKIR_COOKIE } from "@/lib/no-ongkir";

export async function readNoOngkirFlag(param: string | string[] | undefined): Promise<boolean> {
  if (isNoOngkirFlag(param)) return true;
  const jar = await cookies();
  return jar.get(NO_ONGKIR_COOKIE)?.value === "1";
}
