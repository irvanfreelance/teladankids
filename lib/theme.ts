export type Vibe = "Ceria" | "Minimalis" | "Elegan" | "Bold";

export const VIBES: Record<Vibe, { radius: number; header: "solid" | "light" | "dark" }> = {
  Ceria: { radius: 16, header: "solid" },
  Minimalis: { radius: 4, header: "light" },
  Elegan: { radius: 2, header: "dark" },
  Bold: { radius: 10, header: "solid" },
};

function hexToRgb(hex: string): [number, number, number] {
  const h = hex.replace("#", "");
  const n = parseInt(h.length === 3 ? h.split("").map((c) => c + c).join("") : h, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function luminance(hex: string) {
  const [r, g, b] = hexToRgb(hex).map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** Teks putih atau gelap yang lolos kontras AA di atas warna latar. */
export function readableOn(bg: string): string {
  const L = luminance(bg);
  const white = 1.05 / (L + 0.05);
  const dark = (L + 0.05) / 0.05;
  return white >= dark ? "#ffffff" : "#111827";
}

export interface ThemeInput {
  primaryColor: string;
  secondaryColor: string;
  borderRadiusPx: number;
  headerStyle: string;
  fontFamily: string;
}

/** Turunkan CSS variables aman-kontras dari pengaturan toko. */
export function deriveTheme(s: ThemeInput): Record<string, string> {
  const hdrBg = s.headerStyle === "dark" ? "#111827" : s.headerStyle === "light" ? "#ffffff" : s.primaryColor;
  return {
    "--primary": s.primaryColor,
    "--on-primary": readableOn(s.primaryColor),
    "--secondary": s.secondaryColor,
    "--on-secondary": readableOn(s.secondaryColor),
    "--radius": `${s.borderRadiusPx}px`,
    "--header-bg": hdrBg,
    "--on-header": readableOn(hdrBg),
    "--font-brand": `'${s.fontFamily}', var(--font-sans), sans-serif`,
  };
}
