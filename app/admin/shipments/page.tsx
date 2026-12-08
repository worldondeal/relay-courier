import Link from "next/link";
import type { Metadata } from "next";
import PanelShell from "@/components/PanelShell";
import StatusChip, { STATUS_LABEL } from "@/components/StatusChip";
import { advanceStatus, assignDriver, cancelShipment } from "@/app/actions";
import { requireRole } from "@/lib/auth";
import { getShipments, getUsers } from "@/lib/db";
import { fmtShort } from "@/lib/format";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "All runs", robots: { index: false } };

const NAV = [
  { href: "/admin", label: "Overview", exact: true },
  { href: "/admin/shipments", label: "Runs" },
  { href: "/admin/shipments/new", label: "New run" },
  { href: "/admin/drivers", label: "Fleet" },
];

const FILTERS = [
  { key: "", label: "All" },
  { key: "booked", label: "Booked" },
  { key: "assigned", label: "Assigned" },
  { key: "picked_up", label: "Picked up" },
  { key: "in_transit", label: "In transit" },
  { key: "delivered", label: "Delivered" },
  { key: "cancelled", label: "Cancelled" },
];

const NEXT_LABEL: Record<string, string> = {
  booked: "Accept run",
  assigned: "Mark picked up",
  picked_up: "Mark in transit",
  in_transit: "Mark delivered",
};

export default async function AdminShipments({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; created?: string; assigned?: string; advanced?: string; cancelled?: string; error?: string }>;
}) {
  const user = await requireRole("admin");
  const { status, created, assigned, advanced, cancelled, error } = await searchParams;

  const shipments = getShipments(status ? { status } : {});
  const drivers = getUsers("driver");
  const clients = getUsers("client");
  const booked = shipments.filter((s) => s.status === "booked");

  return (
    <PanelShell user={user} nav={NAV}>
      <div className="flex flex-wrap items-end justify-between gap-4 border-b-[3px] border-ink pb-5">
        <div>
          <p className="font-mono text-[12.5px] font-bold uppercase tracking-[0.18em] text-blue">
            ▪ Dispatch — runs
          </p>
          <h1 className="mt-2 text-[clamp(2rem,5vw,3.25rem)] font-black uppercase leading-none">
            {status ? STATUS_LABEL[status] ?? status : "All runs"}
          </h1>
        </div>
        <Link href="/admin/shipments/new" className="btn py-2.5! text-[14px]!">
          + New run
        </Link>
      </div>

      {/* banners */}
      {created && (
        <p aria-live="polite" className="mt-5 border-2 border-ink bg-acid px-4 py-3 font-mono text-[14px] font-bold uppercase">
          ▪ Created — tracking code {created}
        </p>
      )}
      {assigned && (
        <p aria-live="polite" className="mt-5 border-2 border-ink bg-[#dcfce7] px-4 py-3 font-mono text-[14px] font-bold uppercase">
          ▪ Driver assigned
        </p>
      )}
      {advanced && (
        <p aria-live="polite" className="mt-5 border-2 border-ink bg-[#dbeafe] px-4 py-3 font-mono text-[14px] font-bold uppercase">
          ▪ Status advanced
        </p>
      )}
      {cancelled && (
        <p aria-live="polite" className="mt-5 border-2 border-ink bg-[#fee2e2] px-4 py-3 font-mono text-[14px] font-bold uppercase">
          ▪ Run cancelled
        </p>
      )}
      {error && (
        <p role="alert" className="mt-5 border-2 border-ink bg-[#fee2e2] px-4 py-3 font-mono text-[14px] font-bold uppercase">
          ✕ Could not complete that — check the run state and try again.
        </p>
      )}

      {/* filters */}
      <nav aria-label="Filter runs" className="mt-6 flex flex-wrap gap-2">
        {FILTERS.map((f) => {
          const active = (status ?? "") === f.key;
          return (
            <Link
              key={f.key}
              href={f.key ? `/admin/shipments?status=${f.key}` : "/admin/shipments"}
              className={`cursor-pointer border-2 border-ink px-3.5 py-2 font-mono text-[13px] font-bold uppercase ${
                active ? "bg-ink text-white" : "bg-white hover:bg-acid"
              }`}
            >
              {f.label}
            </Link>
          );
        })}
      </nav>

      {/* table */}
      <div className="mt-6 overflow-x-auto border-[3px] border-ink bg-white shadow-hard-sm">
        <table className="w-full min-w-[900px] text-left">
          <thead>
            <tr className="border-b-[3px] border-ink bg-ink font-mono text-[11.5px] uppercase tracking-wider text-white">
              <th className="px-4 py-2.5">Code / client</th>
              <th className="px-4 py-2.5">Route</th>
              <th className="px-4 py-2.5">Rider</th>
              <th className="px-4 py-2.5">Status</th>
              <th className="px-4 py-2.5">Updated</th>
              <th className="px-4 py-2.5 text-right">Dispatch actions</th>
            </tr>
          </thead>
          <tbody>
            {shipments.map((s) => (
              <tr key={s.id} className="border-b-2 border-dashed border-ink/30 align-top last:border-0 hover:bg-acid/20">
                <td className="px-4 py-3.5">
                  <p className="font-mono text-[13.5px] font-bold">{s.tracking_code}</p>
                  <p className="text-[13.5px] text-mute">{s.client_name}</p>
                  <Link
                    href={`/track/${s.tracking_code}`}
                    className="mt-1 inline-block font-mono text-[12px] font-bold uppercase text-blue hover:text-ink"
                  >
                    track ↗
                  </Link>
                </td>
                <td className="px-4 py-3.5 text-[14px]">
                  <p>{s.pickup}</p>
                  <p className="mt-1 text-mute">
                    <span className="text-orange">→</span> {s.dropoff}
                  </p>
                  <p className="mt-1 font-mono text-[12px] uppercase text-mute">
                    {s.service} · €{s.price}
                  </p>
                </td>
                <td className="px-4 py-3.5 text-[14px] font-semibold">
                  {s.driver_name ?? <span className="font-mono text-[13px] text-orange">unassigned</span>}
                </td>
                <td className="px-4 py-3.5">
                  <StatusChip status={s.status} />
                </td>
                <td className="px-4 py-3.5 font-mono text-[12.5px] text-mute">
                  {fmtShort(s.updated_at)}
                </td>
                <td className="px-4 py-3.5">
                  <div className="flex flex-col items-end gap-2">
                    {s.status === "booked" && (
                      <form action={assignDriver} className="flex gap-2">
                        <input type="hidden" name="shipment_id" value={s.id} />
                        <label htmlFor={`driver-${s.id}`} className="sr-only">
                          Assign driver to {s.tracking_code}
                        </label>
                        <select
                          id={`driver-${s.id}`}
                          name="driver_id"
                          defaultValue=""
                          required
                          className="border-2 border-ink bg-white px-2 py-1.5 font-mono text-[13px]"
                        >
                          <option value="" disabled>
                            choose rider
                          </option>
                          {drivers.map((d) => (
                            <option key={d.id} value={d.id}>
                              {d.name}
                              {d.on_shift ? "" : " (off shift)"}
                            </option>
                          ))}
                        </select>
                        <button
                          type="submit"
                          className="cursor-pointer border-2 border-ink bg-blue px-3 py-1.5 font-mono text-[12.5px] font-bold uppercase text-white hover:bg-ink"
                        >
                          Assign
                        </button>
                      </form>
                    )}

                    {NEXT_LABEL[s.status] && (
                      <form action={advanceStatus}>
                        <input type="hidden" name="shipment_id" value={s.id} />
                        <button
                          type="submit"
                          className="cursor-pointer border-2 border-ink bg-acid px-3 py-1.5 font-mono text-[12.5px] font-bold uppercase hover:bg-ink hover:text-white"
                        >
                          {NEXT_LABEL[s.status]}
                        </button>
                      </form>
                    )}

                    {["booked", "assigned"].includes(s.status) && (
                      <form action={cancelShipment}>
                        <input type="hidden" name="shipment_id" value={s.id} />
                        <button
                          type="submit"
                          className="cursor-pointer font-mono text-[12.5px] font-bold uppercase text-red-600 underline-offset-2 hover:underline"
                        >
                          Cancel run
                        </button>
                      </form>
                    )}

                    {["delivered", "cancelled"].includes(s.status) && (
                      <span className="font-mono text-[12px] uppercase text-mute">closed</span>
                    )}
                  </div>
                </td>
              </tr>
            ))}
            {shipments.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-12 text-center font-mono text-[14.5px] uppercase text-mute">
                  No runs with this status.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <p className="mt-4 font-mono text-[12.5px] uppercase text-mute">
        {shipments.length} shown · {booked.length} awaiting assignment ·{" "}
        {clients.length} active clients
      </p>
    </PanelShell>
  );
}
