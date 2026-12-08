import Link from "next/link";
import type { Metadata } from "next";
import StatusChip, { STATUS_LABEL } from "@/components/StatusChip";
import { getEvents, getShipmentByCode } from "@/lib/db";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Track a run" };

type Props = { params: Promise<{ code: string }> };

function fmt(iso: string): string {
  return new Date(iso).toLocaleString("en-GB", {
    weekday: "short",
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default async function TrackPage({ params }: Props) {
  const { code } = await params;
  const shipment = getShipmentByCode(decodeURIComponent(code));

  if (!shipment) {
    return (
      <main className="container-x flex min-h-dvh flex-col items-start justify-center py-16">
        <p className="font-mono text-[13px] font-bold uppercase tracking-widest text-orange">
          No match
        </p>
        <h1 className="mt-4 max-w-[16ch] text-[clamp(2.5rem,8vw,5rem)] font-black uppercase leading-[0.9]">
          Nothing under that code.
        </h1>
        <p className="mt-5 max-w-[46ch] text-[17px] text-ink/75">
          Codes look like <span className="font-mono font-bold">RLY-K7F2Q9</span>.
          Check the SMS or email from dispatch and try again.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link href="/" className="btn">
            Back to home
          </Link>
          <Link href="/#track" className="btn btn-ghost">
            Try another code
          </Link>
        </div>
      </main>
    );
  }

  const events = getEvents(shipment.id);
  const done = shipment.status === "delivered" || shipment.status === "cancelled";

  return (
    <main className="min-h-dvh pb-16">
      <header className="border-b-[3px] border-ink bg-paper">
        <div className="container-x flex items-center justify-between gap-4 py-3.5">
          <Link href="/" className="flex items-center gap-2.5" aria-label="Relay home">
            <span className="flex h-9 w-9 items-center justify-center border-[3px] border-ink bg-acid font-mono text-[16px] font-bold">
              R
            </span>
            <span className="font-mono text-[14px] font-bold uppercase tracking-widest">
              Relay <span className="text-blue">/</span> Track
            </span>
          </Link>
          <Link href="/login" className="btn btn-dark py-2.5! px-5! text-[13px]!">
            Panel login
          </Link>
        </div>
      </header>

      <div className="container-x grid gap-8 py-10 lg:grid-cols-[1.2fr_0.8fr]">
        {/* left: status + route */}
        <section>
          <div className="flex flex-wrap items-center gap-3">
            <StatusChip status={shipment.status} />
            <span className="font-mono text-[13px] font-bold uppercase tracking-wider text-mute">
              {shipment.tracking_code} · {shipment.service}
            </span>
          </div>

          <h1 className="mt-5 text-[clamp(2.4rem,7vw,4.5rem)] font-black uppercase leading-[0.9]">
            {STATUS_LABEL[shipment.status] ?? shipment.status}
          </h1>

          <div className="mt-8 border-[3px] border-ink bg-white shadow-hard">
            <div className="grid gap-0 divide-y-[3px] divide-ink sm:grid-cols-2 sm:divide-x-[3px] sm:divide-y-0">
              <div className="p-5">
                <p className="label text-blue">Pickup</p>
                <p className="text-[17px] font-bold leading-snug">{shipment.pickup}</p>
                <p className="mt-2 font-mono text-[13px] text-mute">
                  Sender: {shipment.client_name}
                </p>
              </div>
              <div className="p-5">
                <p className="label text-orange">Drop-off</p>
                <p className="text-[17px] font-bold leading-snug">{shipment.dropoff}</p>
                <p className="mt-2 font-mono text-[13px] text-mute">
                  To: {shipment.recipient}
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3 border-t-[3px] border-ink bg-ink px-5 py-3.5 font-mono text-[13px] uppercase text-white">
              <span>
                Rider: <span className="text-acid">{shipment.driver_name ?? "awaiting dispatch"}</span>
              </span>
              <span className="text-white/70">Updated {fmt(shipment.updated_at)}</span>
            </div>
          </div>

          {!done && (
            <p className="mt-6 inline-block border-2 border-ink bg-acid px-4 py-2.5 font-mono text-[13px] font-bold uppercase">
              ▪ Live — refresh for the latest scan
            </p>
          )}
        </section>

        {/* right: timeline */}
        <section aria-label="Shipment history">
          <h2 className="font-mono text-[13px] font-bold uppercase tracking-[0.18em] text-mute">
            Chain of custody
          </h2>
          <ol className="mt-4 border-[3px] border-ink bg-white">
            {[...events].reverse().map((e, i) => (
              <li
                key={e.id}
                className={`flex gap-4 p-4 ${i === 0 ? "bg-acid/30" : ""} ${
                  i !== events.length - 1 ? "border-b-2 border-dashed border-ink/40" : ""
                }`}
              >
                <span
                  className={`mt-1 h-3 w-3 shrink-0 border-2 border-ink ${
                    i === 0 ? "bg-orange" : "bg-white"
                  }`}
                  aria-hidden="true"
                />
                <div className="min-w-0">
                  <p className="font-mono text-[13px] font-bold uppercase">
                    {STATUS_LABEL[e.status] ?? e.status}
                  </p>
                  <p className="mt-0.5 text-[15px] leading-snug text-ink/75">{e.note}</p>
                  <p className="mt-1 font-mono text-[12px] text-mute">{fmt(e.created_at)}</p>
                </div>
              </li>
            ))}
          </ol>

          <div className="mt-6 flex flex-wrap gap-3">
            <Link href="/#track" className="btn btn-ghost">
              ← Track another
            </Link>
            <Link href="/login" className="btn btn-blue">
              Book a run
            </Link>
          </div>
        </section>
      </div>
    </main>
  );
}
