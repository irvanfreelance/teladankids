import type { ReactNode } from "react";

export default function AdminRoot({ children }: { children: ReactNode }) {
  return <div className="min-h-screen w-full bg-gray-50 text-foreground">{children}</div>;
}
