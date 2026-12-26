import "server-only";
import "@/types/auth";
import NextAuth from "next-auth";
import Google from "next-auth/providers/google";
import { cookies } from "next/headers";
import { connection } from "next/server";
import { touchAdminLogin, findAdminByEmail, getAdmin } from "@/server/queries/admins";
import { getAffiliateByCustomer } from "@/server/queries/affiliates";
import { upsertCustomerFromGoogle } from "@/server/queries/customers";
import type { Portal } from "@/types/auth";

const INTENT = "tk_login_intent";
const ADMIN_MAX = 8 * 60 * 60;
const CUSTOMER_MAX = 30 * 24 * 60 * 60;

function intentOf(raw: string | undefined): Portal {
  return raw === "admin" || raw === "affiliate" ? raw : "customer";
}

function homeFor(portal: Portal) {
  if (portal === "admin") return "/admin";
  if (portal === "affiliate") return "/affiliate";
  return "/akun";
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  trustHost: true,
  secret: process.env.AUTH_SECRET,
  logger: {
    error(err) {
      if (err.name === "JWTSessionError") return;
      console.error(err);
    },
  },
  providers: [
    Google({
      clientId: process.env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET,
    }),
  ],
  session: { strategy: "jwt", maxAge: CUSTOMER_MAX },
  pages: { signIn: "/masuk", error: "/masuk" },
  callbacks: {
    async jwt({ token, account, profile }) {
      if (account && profile?.email && profile.email_verified !== false) {
        const jar = await cookies();
        const portal = intentOf(jar.get(INTENT)?.value);
        const email = profile.email.toLowerCase();
        const name = profile.name || email;
        const avatar = typeof profile.picture === "string" ? profile.picture : null;
        jar.delete(INTENT);

        if (portal === "admin") {
          const admin = await findAdminByEmail(email);
          if (!admin?.isActive) {
            token.portal = undefined;
            token.adminId = undefined;
            token.customerId = undefined;
            return token;
          }
          await touchAdminLogin(admin.id);
          token.portal = "admin";
          token.adminId = admin.id;
          token.sessionVersion = admin.sessionVersion;
          token.customerId = undefined;
          token.affiliateId = null;
          token.exp = Math.floor(Date.now() / 1000) + ADMIN_MAX;
          return token;
        }

        const customer = await upsertCustomerFromGoogle({
          sub: String(profile.sub),
          email,
          name,
          avatarUrl: avatar,
        });
        if (!customer.isActive) {
          token.portal = undefined;
          token.customerId = undefined;
          return token;
        }
        const aff = await getAffiliateByCustomer(customer.id);
        token.portal = portal;
        token.customerId = customer.id;
        token.adminId = undefined;
        token.affiliateId = aff?.id ?? null;
        token.affiliateStatus = aff?.status ?? null;
        token.exp = Math.floor(Date.now() / 1000) + CUSTOMER_MAX;
        return token;
      }

      if (token.portal === "admin" && token.adminId) {
        const admin = await getAdmin(Number(token.adminId));
        if (!admin?.isActive || admin.sessionVersion !== Number(token.sessionVersion)) {
          token.portal = undefined;
          token.adminId = undefined;
        }
      }
      return token;
    },
    async session({ session, token }) {
      if (!token.portal) return session;
      session.portal = token.portal;
      session.customerId = token.customerId ? Number(token.customerId) : undefined;
      session.adminId = token.adminId ? Number(token.adminId) : undefined;
      session.affiliateId = token.affiliateId ? Number(token.affiliateId) : null;
      session.affiliateStatus = token.affiliateStatus ?? null;
      session.sessionVersion = token.sessionVersion ? Number(token.sessionVersion) : undefined;
      return session;
    },
    async redirect({ url, baseUrl }) {
      const jar = await cookies();
      const portal = intentOf(jar.get(INTENT)?.value);
      const loginPath = portal === "admin" ? "/admin/login" : portal === "affiliate" ? "/affiliate/login" : "/masuk";
      const target = url.startsWith("/") ? baseUrl + url : url;
      if (target.startsWith(baseUrl)) {
        const parsed = new URL(target);
        if (parsed.pathname === "/masuk" && portal !== "customer") {
          parsed.pathname = loginPath;
          return parsed.toString();
        }
        return target;
      }
      return baseUrl + homeFor(portal);
    },
  },
});

export async function requireCustomer() {
  await connection();
  const session = await auth();
  if (!session?.customerId || (session.portal !== "customer" && session.portal !== "affiliate")) return null;
  return session;
}

export async function requireAdmin() {
  await connection();
  const session = await auth();
  if (!session?.adminId || session.portal !== "admin") return null;
  const admin = await getAdmin(session.adminId);
  if (!admin?.isActive || admin.sessionVersion !== session.sessionVersion) return null;
  return session;
}

export async function requireAffiliate() {
  const session = await requireCustomer();
  if (!session || session.portal !== "affiliate") return null;
  if (!session.affiliateId || session.affiliateStatus !== "active") return { session, active: false as const };
  return { session, active: true as const, affiliateId: session.affiliateId };
}
