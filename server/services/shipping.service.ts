import "server-only";
import { cached, TTL } from "@/server/integrations/redis";
import { calculateCost, roundWeight, searchDestinations, trackWaybill } from "@/server/integrations/rajaongkir";
import { getArea, searchAreas, upsertArea } from "@/server/queries/shipping";
import { getSettings } from "@/server/queries/settings";
import { AppError } from "@/lib/errors";

const FALLBACK_AREAS = [
  { id: "fb-bdg-bojongloa", province: "Jawa Barat", city: "Kota Bandung", district: "Bojongloa Kaler", postalCode: "40231", label: "Bojongloa Kaler, Kota Bandung, Jawa Barat 40231" },
  { id: "fb-bdg-bojongsoang", province: "Jawa Barat", city: "Kab. Bandung", district: "Bojongsoang", postalCode: "40288", label: "Bojongsoang, Kab. Bandung, Jawa Barat 40288" },
  { id: "fb-bgr-bojonggede", province: "Jawa Barat", city: "Kab. Bogor", district: "Bojonggede", postalCode: "16922", label: "Bojonggede, Kab. Bogor, Jawa Barat 16922" },
  { id: "fb-jkt-selatan", province: "DKI Jakarta", city: "Jakarta Selatan", district: "Kebayoran Baru", postalCode: "12110", label: "Kebayoran Baru, Jakarta Selatan, DKI Jakarta 12110" },
  { id: "fb-jkt-pusat", province: "DKI Jakarta", city: "Jakarta Pusat", district: "Tanah Abang", postalCode: "10250", label: "Tanah Abang, Jakarta Pusat, DKI Jakarta 10250" },
  { id: "fb-jkt-timur", province: "DKI Jakarta", city: "Jakarta Timur", district: "Matraman", postalCode: "13110", label: "Matraman, Jakarta Timur, DKI Jakarta 13110" },
  { id: "fb-jkt-barat", province: "DKI Jakarta", city: "Jakarta Barat", district: "Palmerah", postalCode: "11480", label: "Palmerah, Jakarta Barat, DKI Jakarta 11480" },
  { id: "fb-depok", province: "Jawa Barat", city: "Kota Depok", district: "Beji", postalCode: "16421", label: "Beji, Kota Depok, Jawa Barat 16421" },
  { id: "fb-bekasi", province: "Jawa Barat", city: "Kota Bekasi", district: "Bekasi Selatan", postalCode: "17141", label: "Bekasi Selatan, Kota Bekasi, Jawa Barat 17141" },
  { id: "fb-tangerang", province: "Banten", city: "Kota Tangerang", district: "Cipondoh", postalCode: "15148", label: "Cipondoh, Kota Tangerang, Banten 15148" },
  { id: "fb-sby", province: "Jawa Timur", city: "Kota Surabaya", district: "Gubeng", postalCode: "60281", label: "Gubeng, Kota Surabaya, Jawa Timur 60281" },
  { id: "fb-smg", province: "Jawa Tengah", city: "Kota Semarang", district: "Tembalang", postalCode: "50275", label: "Tembalang, Kota Semarang, Jawa Tengah 50275" },
  { id: "fb-ygk", province: "DI Yogyakarta", city: "Kota Yogyakarta", district: "Gondokusuman", postalCode: "55221", label: "Gondokusuman, Kota Yogyakarta, DI Yogyakarta 55221" },
  { id: "fb-mdn", province: "Sumatera Utara", city: "Kota Medan", district: "Medan Baru", postalCode: "20153", label: "Medan Baru, Kota Medan, Sumatera Utara 20153" },
  { id: "fb-mks", province: "Sulawesi Selatan", city: "Kota Makassar", district: "Panakkukang", postalCode: "90231", label: "Panakkukang, Kota Makassar, Sulawesi Selatan 90231" },
];

export async function findAreas(q: string) {
  const query = q.trim();
  if (query.length < 3) return [];
  return cached(`ship:areas:${query.toLowerCase()}`, TTL.shippingAreas, async () => {
    if (!process.env.RAJAONGKIR_API_KEY) {
      const local = await searchAreas(query);
      if (local.length) return local;
      const lower = query.toLowerCase();
      const matched = FALLBACK_AREAS.filter((a) => a.label.toLowerCase().includes(lower));
      const list = matched.length ? matched : [{
        id: `fb-custom-${lower.replace(/[^a-z0-9]+/g, "-")}`,
        province: "Indonesia",
        city: query,
        district: query,
        postalCode: "00000",
        label: `Kec. ${query}, Indonesia`,
      }];
      const saved = [];
      for (const area of list) {
        saved.push(await upsertArea({
          providerAreaId: area.id,
          province: area.province,
          city: area.city,
          district: area.district,
          postalCode: area.postalCode,
          label: area.label,
        }));
      }
      return saved;
    }
    try {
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
    } catch {
      return searchAreas(query);
    }
  });
}

export async function quoteRates(areaId: number, weightGram: number) {
  const settings = await getSettings();
  const area = await getArea(areaId);
  if (!area) throw new AppError(404, "NOT_FOUND", "Wilayah tidak ditemukan");
  const weight = roundWeight(weightGram);
  const kg = Math.max(1, Math.ceil(weight / 1000));
  const enabledSet = new Set(
    (settings?.enabledCouriers ?? "")
      .split(",")
      .map((c) => c.trim().toLowerCase())
      .filter(Boolean),
  );
  const allFallbackRates = [
    { courier: "sicepat", courierName: "SiCepat", service: "REG", description: "Layanan Reguler", cost: 11000 * kg, etd: "2-3 hari" },
    { courier: "jne", courierName: "JNE", service: "REG", description: "Layanan Reguler", cost: 12000 * kg, etd: "2-3 hari" },
    { courier: "jnt", courierName: "J&T Express", service: "EZ", description: "Reguler", cost: 13000 * kg, etd: "2-3 hari" },
    { courier: "anteraja", courierName: "AnterAja", service: "REG", description: "Reguler", cost: 10000 * kg, etd: "2-4 hari" },
  ];
  const fallbackRates = enabledSet.size > 0
    ? allFallbackRates.filter((r) => enabledSet.has(r.courier))
    : allFallbackRates;
  if (!process.env.RAJAONGKIR_API_KEY || !settings?.originProviderAreaId || area.providerAreaId.startsWith("fb-")) {
    return fallbackRates;
  }
  const couriers = settings.enabledCouriers;
  const key = `ship:cost:${settings.originProviderAreaId}:${area.providerAreaId}:${weight}:${couriers}`;
  try {
    const rates = await cached(key, TTL.shippingCost, () =>
      calculateCost(settings.originProviderAreaId!, area.providerAreaId, weight, couriers),
    );
    return rates.length > 0 ? rates : fallbackRates;
  } catch {
    return fallbackRates;
  }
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
