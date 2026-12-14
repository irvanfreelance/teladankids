import { Baby, Crown, Gift, Heart, Layers, Shirt, ShoppingBag, Sparkles, Star, Tag } from "lucide-react";

const ICONS = {
  Shirt,
  Layers,
  Sparkles,
  ShoppingBag,
  Tag,
  Baby,
  Crown,
  Heart,
  Star,
  Gift,
} as const;

export const CATEGORY_ICON_OPTIONS = Object.keys(ICONS) as (keyof typeof ICONS)[];

export function CategoryIcon({
  name,
  iconKey,
  size = 24,
}: {
  name: string;
  iconKey?: string | null;
  size?: number;
}) {
  const fallback: keyof typeof ICONS =
    name.includes("Kaos") || name.includes("Lengan")
      ? "Shirt"
      : name.includes("Hoodie") || name.includes("Jaket")
        ? "Layers"
        : name.includes("Gamis") || name.includes("Koko")
          ? "Sparkles"
          : name.includes("Aksesori")
            ? "ShoppingBag"
            : "Tag";
  const key = (iconKey && iconKey in ICONS ? iconKey : fallback) as keyof typeof ICONS;
  const Comp = ICONS[key];
  return <Comp size={size} className="text-primary" aria-hidden />;
}
