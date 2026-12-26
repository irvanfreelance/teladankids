import { Suspense } from "react";
import { requireActiveAffiliate } from "@/server/affiliate/guard";
import { listMaterials } from "@/server/queries/materials";
import { countDownload } from "@/server/affiliate/actions";
import { sanitizeRich } from "@/lib/html";

async function AffiliateMaterialsContent() {
  const aff = await requireActiveAffiliate();
  const materials = await listMaterials();
  const origin = process.env.APP_URL || "http://localhost:3000";
  const storeLink = `${origin}/?ref=${aff.refSlug}`;

  return (
    <section>
      <h1 className="mb-3 text-xl font-extrabold">Materi promosi</h1>
      {materials.length === 0 ? (
        <p className="rounded-theme bg-white p-4 text-xs text-gray-400 shadow-2xs">Belum ada materi promosi.</p>
      ) : (
        materials.map((m) => (
          <article key={m.id} className="mb-3 rounded-theme bg-white p-4 text-sm shadow-2xs">
            <p className="font-bold">{m.title}</p>
            <a className="mt-1 inline-block text-xs font-semibold text-primary hover:underline" href={m.fileUrl}>
              Unduh materi
            </a>
            {m.captionHtml && (
              <div
                className="mt-2 text-xs text-gray-600"
                dangerouslySetInnerHTML={{
                  __html: sanitizeRich(m.captionHtml).replaceAll("</p>", `</p>`) + `<p>${storeLink}</p>`,
                }}
              />
            )}
            <form action={countDownload} className="mt-2">
              <input type="hidden" name="id" value={m.id} />
              <button className="text-xs text-gray-400 hover:text-gray-600">Hitung unduhan</button>
            </form>
          </article>
        ))
      )}
    </section>
  );
}

export default function AffiliateMaterialsPage() {
  return (
    <Suspense fallback={<div className="rounded-theme bg-white p-6 text-center text-sm text-gray-500">Memuat...</div>}>
      <AffiliateMaterialsContent />
    </Suspense>
  );
}
