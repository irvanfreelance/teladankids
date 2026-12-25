import Link from "next/link";
import { startGoogleLogin } from "@/server/auth/actions";

export const instant = false;

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5 shrink-0" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.3 0 6.08-1.09 8.1-2.96l-3.88-3.05c-1.09.73-2.48 1.16-4.22 1.16-3.24 0-5.99-2.19-6.97-5.13H1.02v3.14C3.04 21.18 7.21 24 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.03 14.02c-.25-.73-.39-1.52-.39-2.32s.14-1.59.39-2.32V6.24H1.02A11.98 11.98 0 0 0 0 11.7c0 1.94.46 3.77 1.02 5.46l4.01-3.14Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.79 0 3.4.62 4.67 1.83l3.5-3.5C18.07 1.19 15.3 0 12 0 7.21 0 3.04 2.82 1.02 6.24l4.01 3.14C6.01 6.94 8.76 4.75 12 4.75Z"
      />
    </svg>
  );
}

export default async function AdminLogin({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const sp = await searchParams;
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-gray-50 px-4 py-12">
      <div className="w-full max-w-md rounded-theme border border-gray-200 bg-white p-8 shadow-sm">
        <div className="flex items-center gap-3 border-b border-gray-100 pb-5">
          <div className="flex h-11 w-11 items-center justify-center rounded-theme-sm bg-primary-soft text-primary">
            <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
              <path
                d="M12 3l7 3v5c0 5-3.5 8.5-7 10-3.5-1.5-7-5-7-10V6l7-3Z"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path d="M9.5 12.5l1.75 1.75L15 10.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
          <div>
            <span className="inline-flex items-center rounded-full bg-primary-soft px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-primary">
              Merchant &amp; Admin Portal
            </span>
            <p className="mt-0.5 text-xs font-medium text-gray-500">Teladan Kids</p>
          </div>
        </div>

        <h1 className="mt-6 text-2xl font-extrabold tracking-tight text-gray-900">Masuk Panel Admin</h1>
        <p className="mt-2 text-sm leading-relaxed text-gray-500">
          Akses khusus pengelola toko. Gunakan akun Google yang sudah terdaftar sebagai admin.
        </p>

        {sp.error && (
          <div className="mt-4 rounded-theme-sm border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-600">
            Akun Google ini tidak terdaftar sebagai admin toko.
          </div>
        )}

        <form className="mt-6" action={startGoogleLogin.bind(null, "admin", "/admin")}>
          <button
            type="submit"
            className="flex w-full items-center justify-center gap-3 rounded-theme border border-gray-300 bg-white px-4 py-3 text-sm font-bold text-gray-800 shadow-xs transition hover:bg-gray-50 active:opacity-80"
          >
            <GoogleIcon />
            <span>Masuk dengan Google</span>
          </button>
        </form>

        <div className="mt-6 border-t border-gray-100 pt-5 text-center">
          <Link href="/" className="text-xs font-medium text-gray-500 transition hover:text-gray-800">
            &larr; Kembali ke halaman toko
          </Link>
        </div>
      </div>
    </div>
  );
}
