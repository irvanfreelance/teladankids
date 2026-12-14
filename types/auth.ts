import "next-auth";
import "@auth/core/jwt";

export type Portal = "customer" | "affiliate" | "admin";

declare module "next-auth" {
  interface Session {
    portal?: Portal;
    customerId?: number;
    adminId?: number;
    affiliateId?: number | null;
    affiliateStatus?: string | null;
    sessionVersion?: number;
  }
}

declare module "@auth/core/jwt" {
  interface JWT {
    portal?: Portal;
    customerId?: number;
    adminId?: number;
    affiliateId?: number | null;
    affiliateStatus?: string | null;
    sessionVersion?: number;
  }
}
