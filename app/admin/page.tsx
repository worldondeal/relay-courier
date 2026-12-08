import Link from "next/link";
import type { Metadata } from "next";
import PanelShell from "@/components/PanelShell";
import StatusChip from "@/components/StatusChip";
import CountUp from "@/components/CountUp";
import Reveal from "@/components/Reveal";
import { requireRole } from "@/lib/auth";
import { getShipments, getStats } from "@/lib/db";
import { fmtShort } from "@/lib/format";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Dispatch board", robots: { index: false } };

const NAV = [
  { href: "/admin", label: "Overview", exact: true },
  { href: "/admin/shipments", label: "Runs" },
  { href: "/admin/shipments/new", label: "New run" },
  { href: "/admin/drivers", label: "Fleet" },
];

export default async function AdminHome() {
  const user = await requireRole("admin");
  const stats = getStats();
  const shipments = getShipments();
  const recent = shipments.slice(0, 6);
  const waiting = shipments.filter((s) => s.status === "booked");

  const metrics = [
    { v: stats.active, l: "active runs" },
    { v: stats.driversOnShift, l: "riders on shift" },
    { v: stats.deliveredToday, l: "delivered today" },
    { v: stats.total, l: "total logged" },
    { v: stats.revenue, l: "billed €" },
  ];

  return (
    <PanelShell user={user} nav={NAV}>
      {/* title block */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b-[3px] border-ink pb-5">
        <div>
          <p className="font-mono text-[12.5px] font-bold uppercase tracking-[0.18em] text-blue">
            ▪ Dispatch — {new Date().toLocaleDateString("en-GB", { weekday: "long", day: "2-digit", month: "long" })}
          </p>
          <h1 className="mt-2 text-[clamp(2rem,5vw,3.25rem)] font-black uppercase leading-none">
            Board overview
          </h1>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link href="/admin/shipments/new" className="btn py-2.5! text-[14px]!">
            + New run
          </Link>
          <Link href="/admin/drivers" className="btn btn-ghost py-2.5! text-[14px]!">
            Fleet
          </Link>
        </div>
      </div>

      {/* metrics */}
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {metrics.map((m, i) => (
          <Reveal key={m.l} delay={i * 0.05}>
            <div className="hard h-full p-4 shadow-hard-sm">
              <p className="text-[34px] font-black leading-none">
                <CountUp value={m.v} />
              </p>
              <p className="mt-2 font-mono text-[12px] uppercase tracking-wider text-mute">
                {m.l}
              </p>
            </div>
          </Reveal>
        ))}
      </div>

      <div className="mt-7 grid gap-6 lg:grid-cols-[1.6fr_1fr]">
        {/* recent runs */}
        <section>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-[20px] font-black uppercase">Latest runs</h2>
            <Link
              href="/admin/shipments"
              className="cursor-pointer font-mono text-[13px] font-bold uppercase text-blue hover:text-ink"
            >
              All runs →
            </Link>
          </div>

          <div className="overflow-x-auto border-[3px] border-ink bg-white shadow-hard-sm">
            <table className="w-full min-w-[640px] text-left">
              <thead>
                <tr className="border-b-[3px] border-ink bg-ink font-mono text-[11.5px] uppercase tracking-wider text-white">
                  <th className="px-4 py-2.5">Code</th>
                  <th className="px-4 py-2.5">Route</th>
                  <th className="px-4 py-2.5">Rider</th>
                  <th className="px-4 py-2.5">Status</th>
                  <th className="px-4 py-2.5">Updated</th>
                </tr>
              </thead>
              <tbody>
                {recent.map((s) => (
                  <tr key={s.id} className="border-b-2 border-dashed border-ink/30 last:border-0 hover:bg-acid/25">
                    <td className="px-4 py-3 font-mono text-[13px] font-bold">
                      <Link href="/admin/shipments" className="cursor-pointer hover:text-blue">
                        {s.tracking_code}
                      </Link>
                    </td>
                    <td className="px-4 py-3 text-[14px]">
                      <span className="text-mute">{s.pickup.split(",")[0]}</span>
                      <span className="mx-1.5 text-orange">→</span>
                      {s.dropoff.split(",")[0]}
                    </td>
                    <td className="px-4 py-3 text-[14px] font-semibold">
                      {s.driver_name ?? "—"}
                    </td>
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

        {/* side: waiting + actions */}
        <aside className="grid content-start gap-5">
          <div className="border-[3px] border-ink bg-orange p-5 text-white shadow-hard-sm">
            <p className="font-mono text-[12px] font-bold uppercase tracking-widest">
              ▪ Awaiting assignment
            </p>
            <p className="mt-2 text-[52px] font-black leading-none">
              <CountUp value={waiting.length} />
            </p>
            <p className="mt-2 text-[15px] text-white/90">
              {waiting.length === 0
                ? "Board is clear — every run has a rider."
                : "Booked runs still need a rider."}
            </p>
            {waiting.length > 0 && (
              <Link
                href="/admin/shipments?status=booked"
                className="mt-4 inline-block border-2 border-ink bg-white px-4 py-2 font-mono text-[13px] font-bold uppercase text-ink hover:bg-acid"
              >
                Assign now →
              </Link>
            )}
          </div>

          <div className="hard p-5 shadow-hard-sm">
            <p className="font-mono text-[12px] font-bold uppercase tracking-widest text-blue">
              ▪ Shortcuts
            </p>
            <div className="mt-4 grid gap-2.5">
              <Link href="/admin/shipments/new" className="btn w-full justify-start!">
                Book a run for a client
              </Link>
              <Link href="/admin/drivers" className="btn btn-ghost w-full justify-start!">
                Manage the fleet
              </Link>
              <Link href="/" className="btn btn-ghost w-full justify-start!">
                View public site ↗
              </Link>
            </div>
          </div>
        </aside>
      </div>
    </PanelShell>
  );
}
