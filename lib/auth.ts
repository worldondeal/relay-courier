import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { randomBytes } from "node:crypto";
import { getDb, type Role, type User } from "./db";

const COOKIE = "relay_session";
const SESSION_DAYS = 7;

export type SessionUser = Pick<User, "id" | "email" | "name" | "role">;

export const ROLE_HOME: Record<Role, string> = {
  admin: "/admin",
  driver: "/driver",
  client: "/client",
};

export async function createSession(userId: number): Promise<void> {
  const token = randomBytes(32).toString("hex");
  const expires = new Date(Date.now() + SESSION_DAYS * 86_400_000);
  getDb()
    .prepare("INSERT INTO sessions (token, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)")
    .run(token, userId, expires.toISOString(), new Date().toISOString());

  const store = await cookies();
  store.set(COOKIE, token, { httpOnly: true, sameSite: "lax", path: "/", expires });
}

export async function getSessionUser(): Promise<SessionUser | undefined> {
  const store = await cookies();
  const token = store.get(COOKIE)?.value;
  if (!token) return undefined;
  return getDb()
    .prepare(
      `SELECT u.id, u.email, u.name, u.role
       FROM sessions s JOIN users u ON u.id = s.user_id
       WHERE s.token = ? AND s.expires_at > ?`
    )
    .get(token, new Date().toISOString()) as SessionUser | undefined;
}

export async function destroySession(): Promise<void> {
  const store = await cookies();
  const token = store.get(COOKIE)?.value;
  if (token) getDb().prepare("DELETE FROM sessions WHERE token = ?").run(token);
  store.delete(COOKIE);
}

/** Any signed-in user. */
export async function requireUser(): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  return user;
}

/** Signed-in user with a specific role (or the admin who may access everything). */
export async function requireRole(...roles: Role[]): Promise<SessionUser> {
  const user = await requireUser();
  if (user.role !== "admin" && !roles.includes(user.role)) {
    redirect(ROLE_HOME[user.role]);
  }
  return user;
}
