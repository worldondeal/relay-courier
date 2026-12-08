import Database from "better-sqlite3";
import fs from "node:fs";
import path from "node:path";
import { hashPassword } from "./password";

/* ────────────────────────────────────────────────────────────
   RELAY Courier — SQLite store
   Tables: users, sessions, shipments, shipment_events
   Roles:  admin (dispatch) · driver · client
   ──────────────────────────────────────────────────────────── */

const DATA_DIR = path.join(process.cwd(), "data");
const DB_PATH = path.join(DATA_DIR, "relay.db");

export type Role = "admin" | "driver" | "client";

export type User = {
  id: number;
  email: string;
  name: string;
  role: Role;
  phone: string;
  vehicle: string;
  on_shift: number;
  created_at: string;
};

export type ShipmentStatus =
  | "booked"
  | "assigned"
  | "picked_up"
  | "in_transit"
  | "delivered"
  | "cancelled";

export type Shipment = {
  id: number;
  tracking_code: string;
  client_id: number;
  driver_id: number | null;
  pickup: string;
  dropoff: string;
  recipient: string;
  service: "express" | "standard";
  status: ShipmentStatus;
  price: number;
  created_at: string;
  updated_at: string;
  client_name?: string;
  driver_name?: string;
};

export type ShipmentEvent = {
  id: number;
  shipment_id: number;
  status: string;
  note: string;
  created_at: string;
};

let _db: Database.Database | null = null;

const PW = "relay2026";

function seed(db: Database.Database) {
  const count = db.prepare("SELECT COUNT(*) AS c FROM users").get() as { c: number };
  if (count.c > 0) return;

  const insertUser = db.prepare(
    `INSERT INTO users (email, name, role, phone, vehicle, on_shift, password_hash, created_at)
     VALUES (@email, @name, @role, @phone, @vehicle, @on_shift, @password_hash, @created_at)`
  );
  const now = new Date().toISOString();
  const hash = hashPassword(PW);

  const users = [
    { email: "dispatch@relay.example", name: "Ana Kovač", role: "admin", phone: "+49 30 1100 2200", vehicle: "—", on_shift: 1 },
    { email: "kim@relay.example", name: "Kim Larsen", role: "driver", phone: "+49 151 2233 4455", vehicle: "Cargo bike #04", on_shift: 1 },
    { email: "sam@relay.example", name: "Sam Okafor", role: "driver", phone: "+49 152 7788 9900", vehicle: "Van · B-KL 882", on_shift: 1 },
    { email: "studio@neugrafik.de", name: "Neu Grafik Studio", role: "client", phone: "+49 30 4455 6677", vehicle: "—", on_shift: 0 },
    { email: "lena@brotundzeit.de", name: "Brot & Zeit GmbH", role: "client", phone: "+49 30 9988 7766", vehicle: "—", on_shift: 0 },
  ];
  const txU = db.transaction(() => {
    for (const u of users) insertUser.run({ ...u, on_shift: u.on_shift, password_hash: hash, created_at: now });
  });
  txU();

  const ids = Object.fromEntries(
    (db.prepare("SELECT id, email FROM users").all() as { id: number; email: string }[]).map((r) => [r.email, r.id])
  );

  const insertShipment = db.prepare(
    `INSERT INTO shipments (tracking_code, client_id, driver_id, pickup, dropoff, recipient, service, status, price, created_at, updated_at)
     VALUES (@tracking_code, @client_id, @driver_id, @pickup, @dropoff, @recipient, @service, @status, @price, @created_at, @updated_at)`
  );
  const insertEvent = db.prepare(
    `INSERT INTO shipment_events (shipment_id, status, note, created_at)
     VALUES (?, ?, ?, ?)`
  );

  const day = 86_400_000;
  const iso = (offsetDays: number, hours: number) =>
    new Date(Date.now() - offsetDays * day).toISOString().slice(0, 11) +
    String(hours).padStart(2, "0") + ":00:00.000Z";

  type S = {
    code: string; client: string; driver: string | null; pickup: string; dropoff: string;
    recipient: string; service: "express" | "standard"; status: ShipmentStatus; price: number; days: number; hour: number;
  };

  const rows: S[] = [
    { code: "RLY-K7F2Q9", client: "studio@neugrafik.de", driver: "kim@relay.example", pickup: "Kreuzberg, Ritterstr. 12", dropoff: "Mitte, Torstr. 140", recipient: "Druckerei Wolf", service: "express", status: "in_transit", price: 24, days: 0, hour: 9 },
    { code: "RLY-B3M8X1", client: "studio@neugrafik.de", driver: "sam@relay.example", pickup: "Kreuzberg, Ritterstr. 12", dropoff: "Charlottenburg, Kurfürstendamm 22", recipient: "Galerie Halle 9", service: "standard", status: "picked_up", price: 18, days: 0, hour: 10 },
    { code: "RLY-T9W4L6", client: "lena@brotundzeit.de", driver: "kim@relay.example", pickup: "Neukölln, Weserstr. 45", dropoff: "Friedrichshain, Boxhagener 10", recipient: "Café Morgenrot", service: "express", status: "delivered", price: 22, days: 0, hour: 7 },
    { code: "RLY-Q2H5N8", client: "lena@brotundzeit.de", driver: null, pickup: "Neukölln, Weserstr. 45", dropoff: "Prenzlauer Berg, Kollwitzstr. 33", recipient: "Hotel Zeder", service: "standard", status: "booked", price: 16, days: 0, hour: 11 },
    { code: "RLY-R6V1C4", client: "studio@neugrafik.de", driver: "sam@relay.example", pickup: "Kreuzberg, Ritterstr. 12", dropoff: "Hamburg, Neuer Wall 12", recipient: "Kontor Nord", service: "express", status: "assigned", price: 89, days: 0, hour: 8 },
    { code: "RLY-Z8P3T7", client: "lena@brotundzeit.de", driver: "sam@relay.example", pickup: "Neukölln, Weserstr. 45", dropoff: "Schöneberg, Akazienstr. 20", recipient: "Blumen Kranz", service: "standard", status: "delivered", price: 14, days: 1, hour: 14 },
    { code: "RLY-M4D9K2", client: "studio@neugrafik.de", driver: "kim@relay.example", pickup: "Kreuzberg, Ritterstr. 12", dropoff: "Warschauer Str. 12, Berlin", recipient: "Studio Funksignal", service: "express", status: "delivered", price: 20, days: 2, hour: 16 },
    { code: "RLY-J1S6B5", client: "lena@brotundzeit.de", driver: null, pickup: "Neukölln, Weserstr. 45", dropoff: "Tempelhof, Tempelhofer Damm 8", recipient: "Bäckerei Süd", service: "standard", status: "cancelled", price: 12, days: 3, hour: 12 },
    { code: "RLY-G5Y7E3", client: "studio@neugrafik.de", driver: "kim@relay.example", pickup: "Kreuzberg, Ritterstr. 12", dropoff: "München, Maximilianstr. 1", recipient: "Agentur Süd", service: "express", status: "delivered", price: 120, days: 4, hour: 10 },
  ];

  const progression: Record<ShipmentStatus, ShipmentStatus[]> = {
    booked: ["booked"],
    assigned: ["booked", "assigned"],
    picked_up: ["booked", "assigned", "picked_up"],
    in_transit: ["booked", "assigned", "picked_up", "in_transit"],
    delivered: ["booked", "assigned", "picked_up", "in_transit", "delivered"],
    cancelled: ["booked", "cancelled"],
  };

  const notes: Record<string, string> = {
    booked: "Booking received — awaiting dispatch.",
    assigned: "Driver assigned to the run.",
    picked_up: "Parcel collected from sender.",
    in_transit: "On the way to the recipient.",
    delivered: "Handed over. Signed for.",
    cancelled: "Cancelled by sender.",
  };

  const txS = db.transaction(() => {
    for (const s of rows) {
      const res = insertShipment.run({
        tracking_code: s.code,
        client_id: ids[s.client],
        driver_id: s.driver ? ids[s.driver] : null,
        pickup: s.pickup,
        dropoff: s.dropoff,
        recipient: s.recipient,
        service: s.service,
        status: s.status,
        price: s.price,
        created_at: iso(s.days, s.hour),
        updated_at: iso(s.days, Math.min(s.hour + 3, 23)),
      });
      const sid = Number(res.lastInsertRowid);
      progression[s.status].forEach((st, i) => {
        insertEvent.run(sid, st, notes[st], iso(s.days, Math.min(s.hour + i, 23)));
      });
    }
  });
  txS();
}

export function getDb(): Database.Database {
  if (_db) return _db;

  fs.mkdirSync(DATA_DIR, { recursive: true });
  const db = new Database(DB_PATH);
  db.pragma("journal_mode = WAL");
  db.pragma("foreign_keys = ON");

  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      role TEXT NOT NULL CHECK (role IN ('admin','driver','client')),
      phone TEXT NOT NULL DEFAULT '',
      vehicle TEXT NOT NULL DEFAULT '',
      on_shift INTEGER NOT NULL DEFAULT 0,
      password_hash TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS sessions (
      token TEXT PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      expires_at TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS shipments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      tracking_code TEXT NOT NULL UNIQUE,
      client_id INTEGER NOT NULL REFERENCES users(id),
      driver_id INTEGER REFERENCES users(id),
      pickup TEXT NOT NULL,
      dropoff TEXT NOT NULL,
      recipient TEXT NOT NULL DEFAULT '',
      service TEXT NOT NULL DEFAULT 'standard',
      status TEXT NOT NULL DEFAULT 'booked',
      price REAL NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS shipment_events (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      shipment_id INTEGER NOT NULL REFERENCES shipments(id) ON DELETE CASCADE,
      status TEXT NOT NULL,
      note TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_shipments_client ON shipments(client_id);
    CREATE INDEX IF NOT EXISTS idx_shipments_driver ON shipments(driver_id);
    CREATE INDEX IF NOT EXISTS idx_events_shipment ON shipment_events(shipment_id);
  `);

  seed(db);
  _db = db;
  return db;
}

/* ──────────────────── queries ──────────────────── */

export function getUsers(role?: Role): User[] {
  const db = getDb();
  return (
    role
      ? db.prepare("SELECT * FROM users WHERE role = ? ORDER BY name").all(role)
      : db.prepare("SELECT * FROM users ORDER BY role, name").all()
  ) as User[];
}

export function getUserById(id: number): User | undefined {
  return getDb().prepare("SELECT * FROM users WHERE id = ?").get(id) as User | undefined;
}

export function getShipments(filter: { client?: number; driver?: number; status?: string } = {}): Shipment[] {
  const db = getDb();
  const where: string[] = [];
  const params: Record<string, number | string> = {};
  if (filter.client) {
    where.push("s.client_id = @client");
    params.client = filter.client;
  }
  if (filter.driver) {
    where.push("s.driver_id = @driver");
    params.driver = filter.driver;
  }
  if (filter.status) {
    where.push("s.status = @status");
    params.status = filter.status;
  }
  const sql =
    `SELECT s.*, c.name AS client_name, d.name AS driver_name
     FROM shipments s
     JOIN users c ON c.id = s.client_id
     LEFT JOIN users d ON d.id = s.driver_id
     ${where.length ? "WHERE " + where.join(" AND ") : ""}
     ORDER BY s.created_at DESC`;
  return db.prepare(sql).all(params) as Shipment[];
}

export function getShipmentByCode(code: string): Shipment | undefined {
  return getDb()
    .prepare(
      `SELECT s.*, c.name AS client_name, d.name AS driver_name
       FROM shipments s
       JOIN users c ON c.id = s.client_id
       LEFT JOIN users d ON d.id = s.driver_id
       WHERE s.tracking_code = ?`
    )
    .get(code.trim().toUpperCase()) as Shipment | undefined;
}

export function getShipmentById(id: number): Shipment | undefined {
  return getDb()
    .prepare(
      `SELECT s.*, c.name AS client_name, d.name AS driver_name
       FROM shipments s
       JOIN users c ON c.id = s.client_id
       LEFT JOIN users d ON d.id = s.driver_id
       WHERE s.id = ?`
    )
    .get(id) as Shipment | undefined;
}

export function getEvents(shipmentId: number): ShipmentEvent[] {
  return getDb()
    .prepare("SELECT * FROM shipment_events WHERE shipment_id = ? ORDER BY created_at ASC")
    .all(shipmentId) as ShipmentEvent[];
}

export function getStats() {
  const db = getDb();
  const one = (sql: string) => (db.prepare(sql).get() as { c: number }).c;
  return {
    active: one("SELECT COUNT(*) AS c FROM shipments WHERE status IN ('booked','assigned','picked_up','in_transit')"),
    deliveredToday: one(
      "SELECT COUNT(*) AS c FROM shipments WHERE status = 'delivered' AND date(updated_at) = date('now')"
    ),
    driversOnShift: one("SELECT COUNT(*) AS c FROM users WHERE role = 'driver' AND on_shift = 1"),
    total: one("SELECT COUNT(*) AS c FROM shipments"),
    revenue: (db.prepare("SELECT COALESCE(SUM(price),0) AS s FROM shipments WHERE status != 'cancelled'").get() as { s: number }).s,
    clients: one("SELECT COUNT(*) AS c FROM users WHERE role = 'client'"),
  };
}
