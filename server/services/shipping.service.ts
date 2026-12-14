import "server-only";
import { cached, TTL } from "@/server/integrations/redis";
import { calculateCost, roundWeight, searchDestinations, trackWaybill } from "@/server/integrations/rajaongkir";
import { getArea, searchAreas, upsertArea } from "@/server/queries/shipping";
import { getSettings } from "@/server/queries/settings";
import { AppError } from "@/lib/errors";

export async function findAreas(q: string) {
  const query = q.trim();
  if (query.length < 3) return [];
  return cached(`ship:areas:${query.toLowerCase()}`, TTL.shippingAreas, async () => {
    if (!process.env.RAJAONGKIR_API_KEY) return searchAreas(query);
    const remote = await searchDestinations(query);
    const saved = [];
    for (const area of remote) {
      saved.push(await upsertArea({
        providerAreaId: area.id,
        province: area.province,
        city: area.city,
        district: area.district,
        postalCode: area.postalCode,
        label: area.label,
      }));
    }
    return saved.length ? saved : searchAreas(query);
  });
}

export async function quoteRates(areaId: number, weightGram: number) {
  const settings = await getSettings();
  if (!settings?.originProviderAreaId) {
    throw new AppError(400, "ORIGIN_MISSING", "Asal pengiriman toko belum diatur.");
  }
  const area = await getArea(areaId);
  if (!area) throw new AppError(404, "NOT_FOUND", "Wilayah tidak ditemukan");
  const weight = roundWeight(weightGram);
  const couriers = settings.enabledCouriers;
  const key = `ship:cost:${settings.originProviderAreaId}:${area.providerAreaId}:${weight}:${couriers}`;
  return cached(key, TTL.shippingCost, () =>
    calculateCost(settings.originProviderAreaId!, area.providerAreaId, weight, couriers),
  );
}

export async function priceFor(areaId: number, weightGram: number, courier: string, service: string) {
  const rates = await quoteRates(areaId, weightGram);
  const found = rates.find((r) => r.courier === courier && r.service === service);
  if (!found) throw new AppError(400, "COURIER", "Layanan kurir tidak tersedia. Pilih ulang.");
  return found;
}

export async function trackShipment(waybill: string, courier: string) {
  return trackWaybill(waybill, courier);
}
