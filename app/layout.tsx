import type { Metadata } from "next";
import { Suspense } from "react";
import { Source_Sans_3 } from "next/font/google";
import { Toaster } from "sonner";
import { deriveTheme } from "@/lib/theme";
import { getStoreSettings } from "@/server/loaders/settings";
import { NavProgress } from "@/components/ui/nav-progress";
import "./globals.css";

const sourceSans = Source_Sans_3({ variable: "--font-source", subsets: ["latin"] });

export async function generateMetadata(): Promise<Metadata> {
  const s = await getStoreSettings();
  const name = s?.storeName ?? "Toko";
  return {
    title: { default: s?.seoDefaultTitle ?? name, template: `%s | ${name}` },
    description: s?.seoDefaultDescription ?? s?.tagline ?? undefined,
    icons: s?.faviconUrl ? { icon: s.faviconUrl, shortcut: s.faviconUrl, apple: s.faviconUrl } : undefined,
    openGraph: { siteName: name, locale: "id_ID", type: "website", images: s?.ogImageUrl ? [s.ogImageUrl] : undefined },
  };
}

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const s = await getStoreSettings();
  const theme = s
    ? deriveTheme({
        primaryColor: s.primaryColor,
        secondaryColor: s.secondaryColor,
        borderRadiusPx: s.borderRadiusPx,
        headerStyle: s.headerStyle,
        fontFamily: s.fontFamily,
      })
    : {};
  return (
    <html lang="id" className={`${sourceSans.variable} h-full antialiased`} style={theme as React.CSSProperties}>
      <body className="min-h-full flex flex-col" suppressHydrationWarning>
        <Suspense fallback={null}>
          <NavProgress />
        </Suspense>
        {children}
        <Toaster position="top-center" richColors />
      </body>
    </html>
  );
}
