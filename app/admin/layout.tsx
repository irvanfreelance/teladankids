import type { ReactNode } from "react";

export default function AdminRoot({ children }: { children: ReactNode }) {
  return <div className="mx-auto min-h-screen w-full max-w-[430px] bg-gray-100 text-foreground shadow-sm">{children}</div>;
}
