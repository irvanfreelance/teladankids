import { startGoogleLogin } from "@/server/auth/actions";

export const instant = false;

export default async function AdminLogin({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const sp = await searchParams;
  return (
    <div className="mx-auto flex min-h-screen max-w-md items-center px-4">
      <div className="w-full rounded-theme bg-gray-900 p-8 text-white">
        <p className="text-xs uppercase tracking-widest text-gray-400">Panel toko</p>
        <h1 className="mt-2 text-2xl font-extrabold">Masuk admin</h1>
        <p className="mt-2 text-sm text-gray-300">Hanya email yang sudah terdaftar di tabel admin. Isi ADMIN_GOOGLE_EMAIL lalu jalankan seed jika akun belum ada.</p>
        {sp.error && <p className="mt-3 text-sm text-red-300">Akun Google ini bukan admin toko.</p>}
        <form className="mt-6" action={startGoogleLogin.bind(null, "admin", "/admin")}>
          <button className="w-full rounded-theme-sm bg-white px-4 py-3 font-bold text-gray-900">Masuk dengan Google</button>
        </form>
      </div>
    </div>
  );
}
