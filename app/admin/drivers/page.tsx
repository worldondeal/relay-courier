import type { Metadata } from "next";
import PanelShell from "@/components/PanelShell";
import { addDriver, toggleShift } from "@/app/actions";
import { requireRole } from "@/lib/auth";
import { getDb, getUsers } from "@/lib/db";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Fleet", robots: { index: false } };

const NAV = [
  { href: "/admin", label: "Overview", exact: true },
  { href: "/admin/shipments", label: "Runs" },
  { href: "/admin/shipments/new", label: "New run" },
  { href: "/admin/drivers", label: "Fleet" },
];

export default async function FleetPage({
  searchParams,
}: {
  searchParams: Promise<{ added?: string; error?: string }>;
}) {
  const user = await requireRole("admin");
  const { added, error } = await searchParams;
  const drivers = getUsers("driver");
  const db = getDb();

  const rows = drivers.map((d) => {
    const stats = db
      .prepare(
        `SELECT COUNT(*) AS total,
                SUM(CASE WHEN status = 'delivered' THEN 1 ELSE 0 END) AS delivered,
                SUM(CASE WHEN status IN ('assigned','picked_up','in_transit') THEN 1 ELSE 0 END) AS active
         FROM shipments WHERE driver_id = ?`
      )
      .get(d.id) as { total: number; delivered: number | null; active: number | null };
    return { ...d, ...stats, delivered: stats.delivered ?? 0, active: stats.active ?? 0 };
  });

  return (
    <PanelShell user={user} nav={NAV}>
      <div className="border-b-[3px] border-ink pb-5">
        <p className="font-mono text-[12.5px] font-bold uppercase tracking-[0.18em] text-blue">
          ▪ Dispatch — fleet
        </p>
        <h1 className="mt-2 text-[clamp(2rem,5vw,3.25rem)] font-black uppercase leading-none">
          Riders on the road
        </h1>
      </div>

      {added && (
        <p aria-live="polite" className="mt-5 border-2 border-ink bg-acid px-4 py-3 font-mono text-[14px] font-bold uppercase">
          ▪ Driver added — login: email / relay2026
        </p>
      )}
      {error && (
        <p role="alert" className="mt-5 border-2 border-ink bg-[#fee2e2] px-4 py-3 font-mono text-[14px] font-bold uppercase">
          ✕ Name and email are required.
        </p>
      )}

      <div className="mt-6 grid gap-6 lg:grid-cols-[1.7fr_1fr]">
        {/* fleet table */}
        <div className="overflow-x-auto border-[3px] border-ink bg-white shadow-hard-sm">
          <table className="w-full min-w-[680px] text-left">
            <thead>
              <tr className="border-b-[3px] border-ink bg-ink font-mono text-[11.5px] uppercase tracking-wider text-white">
                <th className="px-4 py-2.5">Rider</th>
                <th className="px-4 py-2.5">Vehicle</th>
                <th className="px-4 py-2.5">Active</th>
                <th className="px-4 py-2.5">Delivered</th>
                <th className="px-4 py-2.5">Shift</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((d) => (
                <tr key={d.id} className="border-b-2 border-dashed border-ink/30 last:border-0 hover:bg-acid/20">
                  <td className="px-4 py-3.5">
                    <p className="text-[15px] font-bold">{d.name}</p>
                    <p className="font-mono text-[12.5px] text-mute">{d.email}</p>
                    <p className="font-mono text-[12.5px] text-mute">{d.phone}</p>
                  </td>
                  <td className="px-4 py-3.5 text-[14px]">{d.vehicle}</td>
                  <td className="px-4 py-3.5">
                    <span className={`chip ${d.active > 0 ? "bg-orange text-white" : "bg-white"}`}>
                      {d.active}
                    </span>
                  </td>
                  <td className="px-4 py-3.5 font-mono text-[14px] font-bold">{d.delivered}</td>
                  <td className="px-4 py-3.5">
                    <form action={toggleShift}>
                      <input type="hidden" name="driver_id" value={d.id} />
                      <button
                        type="submit"
                        className={`cursor-pointer border-2 border-ink px-3 py-1.5 font-mono text-[12.5px] font-bold uppercase ${
                          d.on_shift ? "bg-[#dcfce7]" : "bg-white text-mute"
                        }`}
                        aria-pressed={d.on_shift === 1}
                      >
                        {d.on_shift ? "▪ on shift" : "off shift"}
                      </button>
                    </form>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* add driver */}
        <aside className="h-fit border-[3px] border-ink bg-white p-5 shadow-hard">
          <p className="font-mono text-[12px] font-bold uppercase tracking-widest text-orange">
            ▪ New rider
          </p>
          <h2 className="mt-2 text-[24px] font-black uppercase leading-none">Add to fleet</h2>

          <form action={addDriver} className="mt-5 grid gap-4">
            <div>
              <label className="label" htmlFor="name">
                Name
              </label>
              <input id="name" name="name" required placeholder="Alex Rivera" className="input" />
            </div>
            <div>
              <label className="label" htmlFor="email">
                Email (login)
              </label>
              <input
                id="email"
                name="email"
                type="email"
                required
                placeholder="alex@relay.example"
                className="input"
              />
            </div>
            <div>
              <label className="label" htmlFor="phone">
                Phone
              </label>
              <input id="phone" name="phone" placeholder="+49 151 0000 0000" className="input" />
            </div>
            <div>
              <label className="label" htmlFor="vehicle">
                Vehicle
              </label>
              <input id="vehicle" name="vehicle" placeholder="Cargo bike #07" className="input" />
            </div>
            <button type="submit" className="btn w-full">
              Add driver →
            </button>
            <p className="font-mono text-[12px] leading-relaxed text-mute">
              Temporary password: relay2026 — rider changes it on first run.
            </p>
          </form>
        </aside>
      </div>
    </PanelShell>
  );
}
