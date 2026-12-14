import type { ReactNode } from "react";

export default function AdminRoot({ children }: { children: ReactNode }) {
  return <div className="min-h-screen bg-gray-100 text-foreground">{children}</div>;
}
