import type { ButtonHTMLAttributes } from "react";

type Variant = "primary" | "secondary" | "outline" | "ghost" | "danger";

const STYLES: Record<Variant, string> = {
  primary: "bg-primary text-on-primary",
  secondary: "bg-secondary text-on-secondary",
  outline: "border border-primary text-primary bg-white",
  ghost: "border border-gray-300 text-gray-700 bg-white",
  danger: "bg-red-600 text-white",
};

export function buttonClass(variant: Variant = "primary", extra = "") {
  return `inline-flex items-center justify-center gap-1.5 px-4 py-2 text-sm font-bold rounded-theme-sm transition active:opacity-75 disabled:opacity-40 disabled:pointer-events-none ${STYLES[variant]} ${extra}`;
}

export function Button({
  variant = "primary", className = "", ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) {
  return <button {...rest} className={buttonClass(variant, className)} />;
}
