import { Suspense } from "react";
import { SafeImg } from "@/components/ui/safe-img";
import { startGoogleLogin } from "@/server/auth/actions";
import { getStoreSettings } from "@/server/loaders/settings";

async function LoginError({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const sp = await searchParams;
  if (!sp.error) return null;
  return (
    <p className="mt-4 rounded-theme-sm bg-red-50 px-3 py-2 text-xs font-medium text-red-600">
      Masuk dengan Google gagal. Silakan coba lagi.
    </p>
  );
}

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden="true">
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

export default async function AffiliateLogin({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const s = await getStoreSettings();
  return (
    <main className="mx-auto flex min-h-screen max-w-md items-center px-4 py-8">
      <div className="w-full rounded-theme border border-gray-100 bg-white p-6 text-center shadow-sm">
        {s?.logoUrl ? (
          <SafeImg src={s.logoUrl} alt={s.storeName} variant="logo" className="mx-auto mb-3 h-12 w-12 rounded-full object-contain" />
        ) : (
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-secondary-soft text-secondary">
            <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" strokeLinecap="round" strokeLinejoin="round" />
              <circle cx="9" cy="7" r="4" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M22 21v-2a4 4 0 0 0-3-3.87" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M16 3.13a4 4 0 0 1 0 7.75" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
        )}
        <p className="text-xs font-bold uppercase tracking-wider text-secondary">Affiliate</p>
        <h1 className="mt-1 text-2xl font-extrabold text-gray-900">Masuk / Daftar Kreator</h1>
        <p className="mt-2 text-sm leading-relaxed text-gray-500">
          Gunakan akun Google untuk masuk atau mendaftar sebagai affiliate. Jika belum terdaftar, kamu akan langsung diarahkan ke formulir pendaftaran.
        </p>

        <Suspense fallback={null}>
          <LoginError searchParams={searchParams} />
        </Suspense>

        <form className="mt-6" action={startGoogleLogin.bind(null, "affiliate", "/affiliate")}>
          <button
            type="submit"
            className="flex w-full items-center justify-center gap-3 rounded-theme bg-secondary px-4 py-3 text-sm font-bold text-on-secondary shadow-xs transition active:opacity-80"
          >
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-white shadow-2xs">
              <GoogleIcon />
            </span>
            <span>Masuk / Daftar dengan Google</span>
          </button>
        </form>
      </div>
    </main>
  );
}
