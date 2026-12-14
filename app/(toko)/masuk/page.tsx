import { startGoogleLogin } from "@/server/auth/actions";

export default async function MasukPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const sp = await searchParams;
  return (
    <div className="mx-auto max-w-md rounded-theme bg-white p-6 text-center shadow-sm">
      <p className="text-sm font-semibold text-primary">Pembeli</p>
      <h1 className="mt-1 text-2xl font-extrabold">Masuk ke akun</h1>
      <p className="mt-2 text-sm text-gray-500">Satu kali lewat Google. Tidak ada kata sandi. Pesanan dan alamat tersimpan di akun ini.</p>
      {sp.error && <p className="mt-3 text-sm text-red-600">Masuk Google gagal. Coba lagi.</p>}
      <form className="mt-6" action={startGoogleLogin.bind(null, "customer", "/akun")}>
        <button className="w-full rounded-theme bg-primary px-4 py-3 font-bold text-on-primary">Masuk dengan Google</button>
      </form>
    </div>
  );
}
