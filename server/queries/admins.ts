import "server-only";
import { db, type Db } from "@/server/db/client";
import { n } from "@/server/db/map";

export interface Admin {
  id: number;
  email: string;
  name: string;
  isActive: boolean;
  sessionVersion: number;
}

export async function findAdminByEmail(email: string, exec: Db = db): Promise<Admin | null> {
  const rows = await exec.query(
    `SELECT id, email, name, is_active, session_version FROM admins WHERE lower(email) = lower($1)`,
    [email],
  );
  const r = rows[0];
  if (!r) return null;
  return {
    id: n(r.id),
    email: String(r.email),
    name: String(r.name),
    isActive: Boolean(r.is_active),
    sessionVersion: n(r.session_version),
  };
}

export async function getAdmin(id: number, exec: Db = db): Promise<Admin | null> {
  const rows = await exec.query(
    `SELECT id, email, name, is_active, session_version FROM admins WHERE id = $1`,
    [id],
  );
  const r = rows[0];
  if (!r) return null;
  return {
    id: n(r.id),
    email: String(r.email),
    name: String(r.name),
    isActive: Boolean(r.is_active),
    sessionVersion: n(r.session_version),
  };
}

export async function touchAdminLogin(id: number, exec: Db = db): Promise<void> {
  await exec.query(`UPDATE admins SET last_login_at = now() WHERE id = $1`, [id]);
}
