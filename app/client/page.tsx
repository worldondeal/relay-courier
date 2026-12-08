import Link from "next/link";
import type { Metadata } from "next";
import PanelShell from "@/components/PanelShell";
import StatusChip from "@/components/StatusChip";
import CountUp from "@/components/CountUp";
import Reveal from "@/components/Reveal";
import { cancelShipment, createShipment } from "@/app/actions";
import { requireRole } from "@/lib/auth";
import { getShipments } from "@/lib/db";
import { fmtShort } from "@/lib/format";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "My shipments", robots: { index: false } };

const NAV = [{ href: "/client", label: "My shipments", exact: true }];

export default async function ClientPage({
  searchParams,
}: {
  searchParams: Promise<{ created?: string; cancelled?: string; error?: string }>;
}) {
  const user = await requireRole("client");
  const { created, cancelled, error } = await searchParams;
  const shipments = getShipments({ client: user.id });

  const active = shipments.filter((s) =>
    ["booked", "assigned", "picked_up", "in_transit"].includes(s.status)
  );
  const delivered = shipments.filter((s) => s.status === "delivered");
  const spend = shipments
    .filter((s) => s.status !== "cancelled")
    .reduce((sum, s) => sum + s.price, 0);

  return (
    <PanelShell user={user} nav={NAV}>
      {/* header */}
      <div className="border-b-[3px] border-ink pb-5">
        <p className="font-mono text-[12.5px] font-bold uppercase tracking-[0.18em] text-blue">
          ▪ Client account — {user.email}
        </p>
        <h1 className="mt-2 text-[clamp(2rem,5vw,3.25rem)] font-black uppercase leading-none">
          Your shipments
        </h1>
      </div>

      {created && (
        <p aria-live="polite" className="mt-5 border-2 border-ink bg-acid px-4 py-3 font-mono text-[14px] font-bold uppercase">
          ▪ Run booked — tracking code {created} ·{" "}
          <Link href={`/track/${created}`} className="underline underline-offset-2">
            watch it move →
          </Link>
        </p>
      )}
      {cancelled && (
        <p aria-live="polite" className="mt-5 border-2 border-ink bg-[#fee2e2] px-4 py-3 font-mono text-[14px] font-bold uppercase">
          ▪ Run cancelled
        </p>
      )}
      {error && (
        <p role="alert" className="mt-5 border-2 border-ink bg-[#fee2e2] px-4 py-3 font-mono text-[14px] font-bold uppercase">
          ✕ {error === "missing" ? "Pickup and drop-off are required." : "Only runs before pickup can be cancelled."}
        </p>
      )}

      {/* stats */}
      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        {[
          { v: active.length, l: "moving now" },
          { v: delivered.length, l: "delivered" },
          { v: spend, l: "billed €" },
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

      <div className="mt-8 grid gap-6 lg:grid-cols-[1fr_380px]">
        {/* shipments list */}
        <section>
          <h2 className="mb-3 text-[22px] font-black uppercase">History</h2>

          {shipments.length === 0 ? (
            <div className="border-[3px] border-dashed border-ink bg-white p-8 text-center">
              <p className="text-[22px] font-black uppercase">No runs yet</p>
              <p className="mt-2 text-[15.5px] text-ink/70">
                Book your first delivery on the right — code lands instantly.
              </p>
            </div>
          ) : (
            <ul className="grid gap-4">
              {shipments.map((s) => (
                <li key={s.id}>
                  <Reveal className="h-full">
                    <article className="border-[3px] border-ink bg-white shadow-hard-sm">
                      <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-dashed border-ink/40 bg-paper px-4 py-2.5">
                        <span className="font-mono text-[13.5px] font-bold">{s.tracking_code}</span>
                        <div className="flex items-center gap-3">
                          <span className="font-mono text-[12.5px] uppercase text-mute">
                            {s.service} · €{s.price}
                          </span>
                          <StatusChip status={s.status} />
                        </div>
                      </div>

                      <div className="grid gap-3 px-4 py-3.5 sm:grid-cols-2">
                        <div>
                          <p className="label text-blue">Pickup</p>
                          <p className="text-[15.5px] font-bold leading-snug">{s.pickup}</p>
                        </div>
                        <div>
                          <p className="label text-orange">Drop-off</p>
                          <p className="text-[15.5px] font-bold leading-snug">
                            {s.dropoff}
                            <span className="mt-0.5 block font-mono text-[13px] font-normal text-mute">
                              to {s.recipient} · rider {s.driver_name ?? "TBA"}
                            </span>
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-3 border-t-2 border-dashed border-ink/40 px-4 py-3">
                        <span className="font-mono text-[12.5px] uppercase text-mute">
                          booked {fmtShort(s.created_at)}
                        </span>
                        <div className="flex items-center gap-4">
                          <Link
                            href={`/track/${s.tracking_code}`}
                            className="cursor-pointer font-mono text-[13px] font-bold uppercase text-blue hover:text-ink"
                          >
                            Track ↗
                          </Link>
                          {["booked", "assigned"].includes(s.status) && (
                            <form action={cancelShipment}>
                              <input type="hidden" name="shipment_id" value={s.id} />
                              <button
                                type="submit"
                                className="cursor-pointer font-mono text-[13px] font-bold uppercase text-red-600 underline-offset-2 hover:underline"
                              >
                                Cancel
                              </button>
                            </form>
                          )}
                        </div>
                      </div>
                    </article>
                  </Reveal>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* booking form */}
        <aside className="h-fit border-[3px] border-ink bg-white p-5 shadow-hard lg:sticky lg:top-6">
          <p className="font-mono text-[12px] font-bold uppercase tracking-widest text-orange">
            ▪ Book a run
          </p>
          <h2 className="mt-2 text-[24px] font-black uppercase leading-none">New delivery</h2>

          <form action={createShipment} className="mt-5 grid gap-4">
            <div>
              <label className="label" htmlFor="pickup">
                Pickup address
              </label>
              <input
                id="pickup"
                name="pickup"
                required
                placeholder="Your address"
                className="input"
              />
            </div>
            <div>
              <label className="label" htmlFor="dropoff">
                Drop-off address
              </label>
              <input
                id="dropoff"
                name="dropoff"
                required
                placeholder="Destination"
                className="input"
              />
            </div>
            <div>
              <label className="label" htmlFor="recipient">
                Recipient
              </label>
              <input id="recipient" name="recipient" placeholder="Who receives it" className="input" />
            </div>
            <div>
              <label className="label" htmlFor="service">
                Service
              </label>
              <select id="service" name="service" defaultValue="express" className="input">
                <option value="express">Express — 90 min</option>
                <option value="standard">Standard — same day</option>
              </select>
            </div>
            <input type="hidden" name="price" value={19} />
            <button type="submit" className="btn w-full">
              Book it →
            </button>
            <p className="font-mono text-[12px] leading-relaxed text-mute">
              Dispatch assigns a rider within minutes. You can cancel any run
              before pickup.
            </p>
          </form>
        </aside>
      </div>
    </PanelShell>
  );
}
