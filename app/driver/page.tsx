import Link from "next/link";
import type { Metadata } from "next";
import PanelShell from "@/components/PanelShell";
import StatusChip from "@/components/StatusChip";
import CountUp from "@/components/CountUp";
import Reveal from "@/components/Reveal";
import { advanceStatus, toggleShift } from "@/app/actions";
import { requireRole } from "@/lib/auth";
import { getDb, getShipments } from "@/lib/db";
import { fmtShort } from "@/lib/format";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "My runs", robots: { index: false } };

const NAV = [{ href: "/driver", label: "My runs", exact: true }];

const NEXT_LABEL: Record<string, string> = {
  assigned: "① Confirm pickup",
  picked_up: "② Start transit",
  in_transit: "③ Mark delivered",
};

export default async function DriverPage({
  searchParams,
}: {
  searchParams: Promise<{ advanced?: string }>;
}) {
  const user = await requireRole("driver");
  const { advanced } = await searchParams;
  const all = getShipments({ driver: user.id });

  const active = all.filter((s) => ["assigned", "picked_up", "in_transit"].includes(s.status));
  const history = all.filter((s) => ["delivered", "cancelled"].includes(s.status));
  const waiting = getShipments({ status: "booked" }).length;

  const db = getDb();
  const me = db.prepare("SELECT vehicle, on_shift FROM users WHERE id = ?").get(user.id) as {
    vehicle: string;
    on_shift: number;
  };
  const deliveredToday = (
    db
      .prepare(
        "SELECT COUNT(*) AS c FROM shipments WHERE driver_id = ? AND status = 'delivered' AND date(updated_at) = date('now')"
      )
      .get(user.id) as { c: number }
  ).c;
  const earnings = (
    db
      .prepare(
        "SELECT COALESCE(SUM(price),0) AS s FROM shipments WHERE driver_id = ? AND status = 'delivered'"
      )
      .get(user.id) as { s: number }
  ).s;

  return (
    <PanelShell user={user} nav={NAV}>
      {/* header */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b-[3px] border-ink pb-5">
        <div>
          <p className="font-mono text-[12.5px] font-bold uppercase tracking-[0.18em] text-blue">
            ▪ Rider — {me.vehicle} ·{" "}
            <span className={me.on_shift ? "text-green-700" : "text-orange"}>
              {me.on_shift ? "on shift" : "off shift"}
            </span>
          </p>
          <h1 className="mt-2 text-[clamp(2rem,5vw,3.25rem)] font-black uppercase leading-none">
            {user.name.split(" ")[0]}'s runs
          </h1>
        </div>
        <form action={toggleShift}>
          <input type="hidden" name="driver_id" value={user.id} />
          <button type="submit" className={`btn ${me.on_shift ? "btn-ghost" : ""}`}>
            {me.on_shift ? "End shift" : "Start shift"}
          </button>
        </form>
      </div>

      {advanced && (
        <p aria-live="polite" className="mt-5 border-2 border-ink bg-acid px-4 py-3 font-mono text-[14px] font-bold uppercase">
          ▪ Status updated — dispatch notified
        </p>
      )}

      {/* stats */}
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { v: active.length, l: "active on bike" },
          { v: deliveredToday, l: "delivered today" },
          { v: history.filter((h) => h.status === "delivered").length, l: "delivered total" },
          { v: earnings, l: "earned €" },
        ].map((m, i) => (
          <Reveal key={m.l} delay={i * 0.05}>
            <div className="hard h-full p-4 shadow-hard-sm">
              <p className="text-[32px] font-black leading-none">
                <CountUp value={m.v} />
              </p>
              <p className="mt-2 font-mono text-[12px] uppercase tracking-wider text-mute">{m.l}</p>
            </div>
          </Reveal>
        ))}
      </div>

      {/* active runs */}
      <section className="mt-8">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-[22px] font-black uppercase">On the road</h2>
          <span className="font-mono text-[13px] uppercase text-mute">
            {waiting} waiting for dispatch
          </span>
        </div>

        {active.length === 0 ? (
          <div className="border-[3px] border-dashed border-ink bg-white p-8 text-center">
            <p className="text-[22px] font-black uppercase">Bike is empty</p>
            <p className="mt-2 text-[15.5px] text-ink/70">
              {me.on_shift
                ? "Dispatch will assign the next run to you shortly."
                : "You are off shift — start your shift to receive runs."}
            </p>
          </div>
        ) : (
          <ul className="grid gap-5 lg:grid-cols-2">
            {active.map((s) => (
              <li key={s.id}>
                <Reveal className="h-full">
                  <article className="flex h-full flex-col border-[3px] border-ink bg-white shadow-hard-sm">
                    <div className="flex items-center justify-between gap-3 border-b-[3px] border-ink bg-ink px-4 py-2.5 text-white">
                      <span className="font-mono text-[13.5px] font-bold">{s.tracking_code}</span>
                      <StatusChip status={s.status} />
                    </div>

                    <div className="grid flex-1 gap-3 p-4">
                      <div>
                        <p className="label text-blue">Pickup</p>
                        <p className="text-[16px] font-bold leading-snug">{s.pickup}</p>
                        <p className="font-mono text-[13px] text-mute">{s.client_name}</p>
                      </div>
                      <div className="border-l-[3px] border-orange pl-3">
                        <p className="label text-orange">Drop-off</p>
                        <p className="text-[16px] font-bold leading-snug">{s.dropoff}</p>
                        <p className="font-mono text-[13px] text-mute">{s.recipient}</p>
                      </div>
                      <div className="flex flex-wrap items-center justify-between gap-2 border-t-2 border-dashed border-ink/40 pt-3 font-mono text-[13px] uppercase text-mute">
                        <span>
                          {s.service} · €{s.price}
                        </span>
                        <span>upd. {fmtShort(s.updated_at)}</span>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-3 border-t-[3px] border-ink p-4">
                      <form action={advanceStatus} className="flex-1">
                        <input type="hidden" name="shipment_id" value={s.id} />
                        <button type="submit" className="btn w-full">
                          {NEXT_LABEL[s.status]}
                        </button>
                      </form>
                      <Link
                        href={`/track/${s.tracking_code}`}
                        className="btn btn-ghost px-4! py-2.5! text-[13px]!"
                      >
                        Details
                      </Link>
                    </div>
                  </article>
                </Reveal>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* history */}
      {history.length > 0 && (
        <section className="mt-10">
          <h2 className="mb-3 text-[22px] font-black uppercase">Completed</h2>
          <div className="overflow-x-auto border-[3px] border-ink bg-white shadow-hard-sm">
            <table className="w-full min-w-[600px] text-left">
              <thead>
                <tr className="border-b-[3px] border-ink bg-ink font-mono text-[11.5px] uppercase tracking-wider text-white">
                  <th className="px-4 py-2.5">Code</th>
                  <th className="px-4 py-2.5">Drop-off</th>
                  <th className="px-4 py-2.5">Status</th>
                  <th className="px-4 py-2.5">Closed</th>
                </tr>
              </thead>
              <tbody>
                {history.slice(0, 8).map((s) => (
                  <tr key={s.id} className="border-b-2 border-dashed border-ink/30 last:border-0 hover:bg-acid/20">
                    <td className="px-4 py-3 font-mono text-[13.5px] font-bold">
                      <Link href={`/track/${s.tracking_code}`} className="cursor-pointer hover:text-blue">
                        {s.tracking_code}
                      </Link>
                    </td>
                    <td className="px-4 py-3 text-[14px]">{s.dropoff}</td>
                    <td className="px-4 py-3">
                      <StatusChip status={s.status} />
                    </td>
                    <td className="px-4 py-3 font-mono text-[12.5px] text-mute">
                      {fmtShort(s.updated_at)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </PanelShell>
  );
}
