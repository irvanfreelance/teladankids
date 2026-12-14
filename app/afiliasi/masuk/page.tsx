import { startGoogleLogin } from "@/server/auth/actions";

export default async function AffiliateLogin({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const sp = await searchParams;
  return (
    <main className="mx-auto flex min-h-screen max-w-md items-center px-4">
      <div className="w-full rounded-theme border-2 border-secondary bg-secondary-soft p-8">
        <p className="text-xs font-bold uppercase tracking-widest text-secondary">Affiliate</p>
        <h1 className="mt-2 text-2xl font-extrabold">Masuk kreator</h1>
        <p className="mt-2 text-sm text-gray-600">Akun Google yang sama dengan pembeli. Setelah disetujui admin, kamu bisa membagikan link dan melihat komisi.</p>
        {sp.error && <p className="mt-3 text-sm text-red-600">Masuk gagal. Coba lagi.</p>}
        <form className="mt-6" action={startGoogleLogin.bind(null, "affiliate", "/afiliasi")}>
          <button className="w-full rounded-theme bg-secondary px-4 py-3 font-bold text-on-secondary">Masuk dengan Google</button>
        </form>
      </div>
    </main>
  );
}
