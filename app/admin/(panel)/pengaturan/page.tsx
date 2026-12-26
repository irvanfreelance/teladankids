import { getSettings } from "@/server/queries/settings";
import { SettingsForm } from "@/components/admin/settings-form";

export default async function SettingsPage() {
  const s = await getSettings();
  if (!s) return <p>Pengaturan toko belum ada. Jalankan seed.</p>;
  return (
    <div className="space-y-4">
      <h1 className="text-xl font-extrabold">Pengaturan toko</h1>
      <SettingsForm settings={s} />
    </div>
  );
}
