"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { randomBytes } from "node:crypto";
import { createSession, destroySession, requireRole, requireUser, ROLE_HOME } from "@/lib/auth";
import { verifyPassword } from "@/lib/password";
import { getDb, getShipmentById, type ShipmentStatus } from "@/lib/db";

function text(value: FormDataEntryValue | null, fallback = ""): string {
  const str = typeof value === "string" ? value.trim() : "";
  return str || fallback;
}

function revalidateAll() {
  revalidatePath("/");
  revalidatePath("/admin");
  revalidatePath("/admin/shipments");
  revalidatePath("/admin/drivers");
  revalidatePath("/driver");
  revalidatePath("/client");
}

/* ──────────────────── auth ──────────────────── */

export async function login(
  _prev: { error: string },
  formData: FormData
): Promise<{ error: string }> {
  const email = text(formData.get("email")).toLowerCase();
  const password = typeof formData.get("password") === "string" ? String(formData.get("password")) : "";

  const user = getDb()
    .prepare("SELECT id, password_hash, role FROM users WHERE email = ?")
    .get(email) as { id: number; password_hash: string; role: keyof typeof ROLE_HOME } | undefined;

  if (!user || !verifyPassword(password, user.password_hash)) {
    return { error: "Wrong credentials. Check the demo logins below." };
  }

  await createSession(user.id);
  redirect(ROLE_HOME[user.role]);
}

export async function logout(): Promise<void> {
  await destroySession();
  redirect("/login");
}

/* ──────────────────── shipments ──────────────────── */

function newTrackingCode(): string {
  const db = getDb();
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  for (let attempt = 0; attempt < 50; attempt++) {
    let code = "RLY-";
    const bytes = randomBytes(6);
    for (let i = 0; i < 6; i++) code += alphabet[bytes[i] % alphabet.length];
    const clash = db.prepare("SELECT 1 FROM shipments WHERE tracking_code = ?").get(code);
    if (!clash) return code;
  }
  throw new Error("could not allocate tracking code");
}

const NEXT_STATUS: Record<string, ShipmentStatus> = {
  booked: "assigned",
  assigned: "picked_up",
  picked_up: "in_transit",
  in_transit: "delivered",
};

export async function createShipment(formData: FormData): Promise<void> {
  const user = await requireUser();
  const db = getDb();

  const pickup = text(formData.get("pickup"));
  const dropoff = text(formData.get("dropoff"));
  const recipient = text(formData.get("recipient"), "Recipient");
  const service = text(formData.get("service"), "standard") === "express" ? "express" : "standard";
  const price = Number(text(formData.get("price"), "0")) || 0;

  // clients book for themselves; admins pick a client
  let clientId: number;
  if (user.role === "client") {
    clientId = user.id;
  } else {
    await requireRole("admin");
    clientId = Number(text(formData.get("client_id"), "0"));
    if (!Number.isFinite(clientId) || clientId <= 0) {
      redirect("/admin/shipments/new?error=noclient");
    }
  }
  if (!pickup || !dropoff) {
    redirect(user.role === "client" ? "/client?error=missing" : "/admin/shipments/new?error=missing");
  }

  const now = new Date().toISOString();
  const code = newTrackingCode();
  const res = db
    .prepare(
      `INSERT INTO shipments (tracking_code, client_id, driver_id, pickup, dropoff, recipient, service, status, price, created_at, updated_at)
       VALUES (?, ?, NULL, ?, ?, ?, ?, 'booked', ?, ?, ?)`
    )
    .run(code, clientId, pickup, dropoff, recipient, service, price, now, now);

  db.prepare(
    "INSERT INTO shipment_events (shipment_id, status, note, created_at) VALUES (?, 'booked', ?, ?)"
  ).run(Number(res.lastInsertRowid), "Booking received — awaiting dispatch.", now);

  revalidateAll();
  redirect(user.role === "client" ? `/client?created=${code}` : `/admin/shipments?created=${code}`);
}

export async function assignDriver(formData: FormData): Promise<void> {
  await requireRole("admin");
  const shipmentId = Number(text(formData.get("shipment_id")));
  const driverId = Number(text(formData.get("driver_id")));
  const shipment = getShipmentById(shipmentId);
  if (!shipment || shipment.status !== "booked" || !driverId) {
    redirect("/admin/shipments?error=assign");
  }

  const now = new Date().toISOString();
  const db = getDb();
  db.transaction(() => {
    db.prepare("UPDATE shipments SET driver_id = ?, status = 'assigned', updated_at = ? WHERE id = ?").run(
      driverId,
      now,
      shipmentId
    );
    db.prepare(
      "INSERT INTO shipment_events (shipment_id, status, note, created_at) VALUES (?, 'assigned', 'Driver assigned to the run.', ?)"
    ).run(shipmentId, now);
  })();

  revalidateAll();
  redirect("/admin/shipments?assigned=1");
}

/** Driver (or admin) moves a run to its next legal status. */
export async function advanceStatus(formData: FormData): Promise<void> {
  const user = await requireUser();
  const shipmentId = Number(text(formData.get("shipment_id")));
  const shipment = getShipmentById(shipmentId);
  if (!shipment) redirect(user.role === "driver" ? "/driver" : "/admin/shipments");

  const isOwner = shipment.driver_id === user.id;
  if (user.role !== "admin" && !(user.role === "driver" && isOwner)) {
    redirect(ROLE_HOME[user.role]);
  }

  const next = NEXT_STATUS[shipment.status];
  if (!next) redirect(user.role === "driver" ? "/driver" : "/admin/shipments?error=terminal");

  const notes: Record<string, string> = {
    assigned: "Driver accepted the run.",
    picked_up: "Parcel collected from sender.",
    in_transit: "On the way to the recipient.",
    delivered: "Handed over. Signed for.",
  };

  const now = new Date().toISOString();
  const db = getDb();
  db.transaction(() => {
    db.prepare("UPDATE shipments SET status = ?, updated_at = ? WHERE id = ?").run(next, now, shipmentId);
    db.prepare(
      "INSERT INTO shipment_events (shipment_id, status, note, created_at) VALUES (?, ?, ?, ?)"
    ).run(shipmentId, next, notes[next] ?? "", now);
  })();

  revalidateAll();
  redirect(user.role === "driver" ? "/driver?advanced=1" : "/admin/shipments?advanced=1");
}

export async function cancelShipment(formData: FormData): Promise<void> {
  const user = await requireUser();
  const shipmentId = Number(text(formData.get("shipment_id")));
  const shipment = getShipmentById(shipmentId);
  if (!shipment) redirect(ROLE_HOME[user.role]);

  const ownsIt = shipment.client_id === user.id;
  if (user.role !== "admin" && !ownsIt) redirect(ROLE_HOME[user.role]);
  if (!["booked", "assigned"].includes(shipment.status)) {
    redirect(user.role === "admin" ? "/admin/shipments?error=toolate" : "/client?error=toolate");
  }

  const now = new Date().toISOString();
  const db = getDb();
  db.transaction(() => {
    db.prepare("UPDATE shipments SET status = 'cancelled', driver_id = NULL, updated_at = ? WHERE id = ?").run(
      now,
      shipmentId
    );
    db.prepare(
      "INSERT INTO shipment_events (shipment_id, status, note, created_at) VALUES (?, 'cancelled', 'Cancelled before pickup.', ?)"
    ).run(shipmentId, now);
  })();

  revalidateAll();
  redirect(user.role === "admin" ? "/admin/shipments?cancelled=1" : "/client?cancelled=1");
}

/* ──────────────────── fleet (admin) ──────────────────── */

export async function addDriver(formData: FormData): Promise<void> {
  await requireRole("admin");
  const name = text(formData.get("name"));
  const email = text(formData.get("email")).toLowerCase();
  const phone = text(formData.get("phone"));
  const vehicle = text(formData.get("vehicle"));
  if (!name || !email) redirect("/admin/drivers?error=missing");

  const db = getDb();
  const exists = db.prepare("SELECT 1 FROM users WHERE email = ?").get(email);
  if (!exists) {
    const { hashPassword } = await import("@/lib/password");
    db.prepare(
      `INSERT INTO users (email, name, role, phone, vehicle, on_shift, password_hash, created_at)
       VALUES (?, ?, 'driver', ?, ?, 1, ?, ?)`
    ).run(email, name, phone, vehicle, hashPassword("relay2026"), new Date().toISOString());
  }

  revalidateAll();
  redirect("/admin/drivers?added=1");
}

export async function toggleShift(formData: FormData): Promise<void> {
  const user = await requireUser();
  const driverId = Number(text(formData.get("driver_id")));
  // admins can toggle anyone; drivers may toggle only themselves
  if (user.role !== "admin" && !(user.role === "driver" && user.id === driverId)) {
    redirect(ROLE_HOME[user.role]);
  }
  const db = getDb();
  db.prepare("UPDATE users SET on_shift = CASE on_shift WHEN 1 THEN 0 ELSE 1 END WHERE id = ? AND role = 'driver'").run(
    driverId
  );
  revalidatePath("/driver");
  revalidatePath("/admin/drivers");
  revalidatePath("/admin");
}
