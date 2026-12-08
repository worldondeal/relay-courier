import Link from "next/link";
import type { Metadata } from "next";
import PanelShell from "@/components/PanelShell";
import { createShipment } from "@/app/actions";
import { requireRole } from "@/lib/auth";
import { getUsers } from "@/lib/db";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "New run", robots: { index: false } };

const NAV = [
  { href: "/admin", label: "Overview", exact: true },
  { href: "/admin/shipments", label: "Runs" },
  { href: "/admin/shipments/new", label: "New run" },
  { href: "/admin/drivers", label: "Fleet" },
];

export default async function NewRunPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const user = await requireRole("admin");
  const { error } = await searchParams;
  const clients = getUsers("client");

  return (
    <PanelShell user={user} nav={NAV}>
      <div className="border-b-[3px] border-ink pb-5">
        <p className="font-mono text-[12.5px] font-bold uppercase tracking-[0.18em] text-blue">
          ▪ Dispatch — booking desk
        </p>
        <h1 className="mt-2 text-[clamp(2rem,5vw,3.25rem)] font-black uppercase leading-none">
          Book a run
        </h1>
      </div>

      {error && (
        <p role="alert" className="mt-5 border-2 border-ink bg-[#fee2e2] px-4 py-3 font-mono text-[14px] font-bold uppercase">
          ✕ {error === "noclient" ? "Pick a client first." : "Pickup and drop-off are required."}
        </p>
      )}

      <form action={createShipment} className="mt-6 grid max-w-[860px] gap-5">
        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label className="label" htmlFor="client_id">
              Client account
            </label>
            <select id="client_id" name="client_id" required defaultValue="" className="input">
              <option value="" disabled>
                select client…
              </option>
              {clients.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} — {c.email}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="label" htmlFor="service">
              Service
            </label>
            <select id="service" name="service" defaultValue="express" className="input">
              <option value="express">Express ring — 90 min (€19+)</option>
              <option value="standard">City standard — same day (€12+)</option>
            </select>
          </div>
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label className="label" htmlFor="pickup">
              Pickup address
            </label>
            <input
              id="pickup"
              name="pickup"
              required
              placeholder="Kreuzberg, Ritterstr. 12"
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
              placeholder="Mitte, Torstr. 140"
              className="input"
            />
          </div>
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label className="label" htmlFor="recipient">
              Recipient / company
            </label>
            <input id="recipient" name="recipient" placeholder="Druckerei Wolf" className="input" />
          </div>
          <div>
            <label className="label" htmlFor="price">
              Price (€)
            </label>
            <input
              id="price"
              name="price"
              type="number"
              min={0}
              step="1"
              defaultValue={19}
              className="input"
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-3 border-t-[3px] border-ink pt-6">
          <button type="submit" className="btn">
            Create run →
          </button>
          <Link href="/admin/shipments" className="btn btn-ghost">
            Cancel
          </Link>
        </div>
      </form>
    </PanelShell>
  );
}
