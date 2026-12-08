import Link from "next/link";
import Marquee from "@/components/Marquee";
import Reveal from "@/components/Reveal";
import CountUp from "@/components/CountUp";
import TrackForm from "@/components/TrackForm";
import { getShipments, getStats } from "@/lib/db";

export const dynamic = "force-dynamic";

const STEPS = [
  { n: "01", t: "Book the run", d: "Two addresses, one form. Confirmation and tracking code in seconds." },
  { n: "02", t: "Dispatch assigns", d: "A rider on shift picks it up. You watch the status flip live." },
  { n: "03", t: "Cross the city", d: "Bikes inside the ring, vans to the airports and beyond." },
  { n: "04", t: "Signed for", d: "Photo proof and timestamp on delivery. Invoice monthly." },
];

const SERVICES = [
  { tag: "90 MIN", title: "Express ring", body: "Inside the S-Bahn ring, door to door in 90 minutes. Courier on your run the moment dispatch confirms.", price: "from €19" },
  { tag: "SAME DAY", title: "City standard", body: "Pickup before 15:00, delivered same day anywhere in Berlin. Tracked end to end.", price: "from €12" },
  { tag: "EUROPE", title: "Studio accounts", body: "Hamburg, Munich, Warsaw, Amsterdam — scheduled runs with monthly invoicing for studios and agencies.", price: "from €79" },
];

const DOORS = [
  { href: "/login", role: "Dispatch", who: "admin", body: "Full board: every run, driver fleet, assignment, reporting." },
  { href: "/login", role: "Drivers", who: "driver", body: "Your runs for the shift. Tap to pick up, transit, deliver." },
  { href: "/login", role: "Clients", who: "client", body: "Book runs, watch them move, keep every receipt in one place." },
];

function fmtTime(iso: string): string {
  return new Date(iso).toLocaleString("en-GB", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function HomePage() {
  const stats = getStats();
  const active = getShipments().filter((s) =>
    ["booked", "assigned", "picked_up", "in_transit"].includes(s.status)
  );

  const ticker = active.length
    ? active.slice(0, 8).map(
        (s) => `${s.tracking_code} · ${s.status.replace("_", " ")} · ${s.dropoff.split(",")[0]} · ${fmtTime(s.updated_at)}`
      )
    : ["ALL RUNS DELIVERED · DISPATCH CLEAR · NEXT SLOT 14:00"];

  return (
    <div className="min-h-dvh">
      {/* ── header ── */}
      <header className="border-b-[3px] border-ink bg-paper">
        <div className="container-x flex items-center justify-between gap-4 py-3.5">
          <Link href="/" className="flex items-center gap-2.5" aria-label="Relay home">
            <span className="flex h-9 w-9 items-center justify-center border-[3px] border-ink bg-acid font-mono text-[16px] font-bold">
              R
            </span>
            <span className="font-mono text-[14px] font-bold uppercase tracking-widest">
              Relay <span className="text-blue">/</span> Courier
            </span>
          </Link>

          <nav className="hidden items-center gap-6 md:flex" aria-label="Primary">
            <a href="#how" className="cursor-pointer font-mono text-[13px] font-semibold uppercase hover:text-blue">
              How
            </a>
            <a href="#services" className="cursor-pointer font-mono text-[13px] font-semibold uppercase hover:text-blue">
              Services
            </a>
            <a href="#track" className="cursor-pointer font-mono text-[13px] font-semibold uppercase hover:text-blue">
              Track
            </a>
          </nav>

          <Link href="/login" className="btn btn-dark py-2.5! px-5! text-[13px]!">
            Panel login
          </Link>
        </div>
      </header>

      {/* ── live ticker ── */}
      <Marquee items={ticker} label="Live runs" />

      {/* ── hero ── */}
      <section className="border-b-[3px] border-ink">
        <div className="container-x grid gap-10 py-12 md:py-16 lg:grid-cols-[1.35fr_0.65fr] lg:gap-8">
          <div>
            <Reveal>
              <p className="font-mono text-[13px] font-bold uppercase tracking-[0.2em] text-blue">
                Berlin · Hamburg · Munich · Warsaw
              </p>
              <h1 className="mt-5 text-[clamp(3rem,10vw,7.5rem)] font-black uppercase leading-[0.88] tracking-[-0.03em]">
                Same day.
                <br />
                <span className="bg-ink px-3 text-acid">No excuses.</span>
              </h1>
              <p className="mt-6 max-w-[46ch] text-[17px] leading-snug text-ink/80 md:text-[19px]">
                Relay moves parcels across the city with riders on shift around
                the clock. Book in forty seconds, watch it move, sign at the
                door.
              </p>
            </Reveal>

            <Reveal delay={0.1}>
              <div id="track" className="mt-8 max-w-[620px] scroll-mt-6">
                <p className="label">Track a run</p>
                <TrackForm />
              </div>
            </Reveal>

            <Reveal delay={0.16}>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link href="/login" className="btn">
                  Book a run →
                </Link>
                <a href="#how" className="btn btn-ghost">
                  How it works
                </a>
              </div>
            </Reveal>
          </div>

          {/* black stats block */}
          <Reveal delay={0.12} className="h-full">
            <aside className="flex h-full flex-col justify-between border-[3px] border-ink bg-ink p-6 text-white shadow-[8px_8px_0_var(--color-blue)]">
              <div>
                <p className="font-mono text-[12px] font-bold uppercase tracking-[0.18em] text-acid">
                  ▪ Network status
                </p>
                <p className="mt-3 text-[15px] leading-snug text-white/75">
                  Updated {fmtTime(new Date().toISOString())} · riders on shift
                  now
                </p>
              </div>

              <dl className="mt-8 grid gap-5">
                <div className="border-t border-white/25 pt-4">
                  <dt className="font-mono text-[12px] uppercase tracking-wider text-white/60">
                    Active runs
                  </dt>
                  <dd className="text-[44px] font-black leading-none text-acid">
                    <CountUp value={stats.active} />
                  </dd>
                </div>
                <div className="border-t border-white/25 pt-4">
                  <dt className="font-mono text-[12px] uppercase tracking-wider text-white/60">
                    Riders on shift
                  </dt>
                  <dd className="text-[44px] font-black leading-none">
                    <CountUp value={stats.driversOnShift} />
                  </dd>
                </div>
                <div className="border-t border-white/25 pt-4">
                  <dt className="font-mono text-[12px] uppercase tracking-wider text-white/60">
                    Delivered today
                  </dt>
                  <dd className="text-[44px] font-black leading-none text-orange">
                    <CountUp value={stats.deliveredToday} />
                  </dd>
                </div>
              </dl>

              <p className="mt-8 font-mono text-[11.5px] uppercase tracking-wider text-white/45">
                Live from dispatch database
              </p>
            </aside>
          </Reveal>
        </div>
      </section>

      {/* ── metrics strip ── */}
      <section className="border-b-[3px] border-ink bg-white">
        <div className="container-x grid divide-ink/15 sm:grid-cols-2 sm:divide-x lg:grid-cols-4">
          {[
            { v: stats.total, l: "runs logged", s: "" },
            { v: stats.deliveredToday, l: "delivered today", s: "" },
            { v: stats.clients, l: "active clients", s: "" },
            { v: stats.revenue, l: "billed (€)", s: "" },
          ].map((m, i) => (
            <Reveal key={m.l} delay={i * 0.06}>
              <div className="px-5 py-7">
                <p className="text-[clamp(2.2rem,4vw,3.2rem)] font-black leading-none">
                  <CountUp value={m.v} suffix={m.s} />
                </p>
                <p className="mt-2 font-mono text-[12.5px] uppercase tracking-wider text-mute">
                  {m.l}
                </p>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* ── how it works ── */}
      <section id="how" className="scroll-mt-6 border-b-[3px] border-ink py-14">
        <div className="container-x">
          <Reveal>
            <h2 className="text-[clamp(2rem,5vw,3.5rem)] font-black uppercase leading-none tracking-tight">
              Four moves, <span className="text-blue">zero drama.</span>
            </h2>
          </Reveal>

          <ol className="mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-4">
            {STEPS.map((s, i) => (
              <li key={s.n}>
                <Reveal delay={i * 0.07} className="h-full">
                  <div className="hard h-full p-5 shadow-hard-sm transition-none hover:-translate-x-1 hover:-translate-y-1 hover:shadow-hard">
                    <span className="font-mono text-[13px] font-bold text-orange">{s.n}</span>
                    <h3 className="mt-3 text-[21px] font-extrabold uppercase leading-tight">{s.t}</h3>
                    <p className="mt-2.5 text-[15px] leading-snug text-ink/75">{s.d}</p>
                  </div>
                </Reveal>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* ── services ── */}
      <section id="services" className="scroll-mt-6 border-b-[3px] border-ink bg-blue py-14 text-white">
        <div className="container-x">
          <Reveal>
            <p className="font-mono text-[13px] font-bold uppercase tracking-[0.2em] text-acid">
              Services
            </p>
            <h2 className="mt-4 text-[clamp(2rem,5vw,3.5rem)] font-black uppercase leading-none tracking-tight">
              Three ways across.
            </h2>
          </Reveal>

          <div className="mt-10 grid gap-5 lg:grid-cols-3">
            {SERVICES.map((s, i) => (
              <div key={s.title}>
                <Reveal delay={i * 0.08} className="h-full">
                  <article className="flex h-full flex-col border-[3px] border-ink bg-white p-6 text-ink shadow-[8px_8px_0_var(--color-ink)]">
                    <span className="self-start border-2 border-ink bg-acid px-2.5 py-1 font-mono text-[11.5px] font-bold uppercase">
                      {s.tag}
                    </span>
                    <h3 className="mt-4 text-[26px] font-black uppercase leading-none">{s.title}</h3>
                    <p className="mt-3 flex-1 text-[15.5px] leading-snug text-ink/75">{s.body}</p>
                    <p className="mt-5 border-t-2 border-ink pt-4 font-mono text-[15px] font-bold">
                      {s.price}
                    </p>
                  </article>
                </Reveal>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── panels ── */}
      <section className="border-b-[3px] border-ink py-14">
        <div className="container-x">
          <Reveal>
            <h2 className="text-[clamp(2rem,5vw,3.5rem)] font-black uppercase leading-none tracking-tight">
              Three doors. <span className="text-orange">Pick yours.</span>
            </h2>
            <p className="mt-4 max-w-[52ch] text-[16.5px] text-ink/75">
              Every panel is a real, role-guarded application — demo logins are
              listed on the sign-in screen.
            </p>
          </Reveal>

          <div className="mt-9 grid gap-5 md:grid-cols-3">
            {DOORS.map((d, i) => (
              <Link key={d.role} href={d.href} className="group block cursor-pointer">
                <Reveal delay={i * 0.07} className="h-full">
                  <div className="hard flex h-full flex-col p-6 shadow-hard transition-none group-hover:-translate-x-1 group-hover:-translate-y-1 group-hover:bg-acid group-hover:shadow-[8px_8px_0_var(--color-ink)]">
                    <p className="font-mono text-[12px] font-bold uppercase tracking-widest text-blue">
                      {d.who} panel
                    </p>
                    <h3 className="mt-3 text-[30px] font-black uppercase leading-none">{d.role}</h3>
                    <p className="mt-3 flex-1 text-[15.5px] leading-snug text-ink/75">{d.body}</p>
                    <span className="mt-5 font-mono text-[14px] font-bold uppercase">
                      Sign in →
                    </span>
                  </div>
                </Reveal>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* ── footer ── */}
      <footer className="bg-ink py-10 text-white">
        <div className="container-x flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="font-mono text-[15px] font-bold uppercase tracking-widest">
              Relay <span className="text-acid">//</span> Courier
            </p>
            <p className="mt-2 max-w-[42ch] text-[14.5px] text-white/65">
              Skalitzer Str. 84, 10997 Berlin · dispatch 24/7 ·
              hello@relay.example
            </p>
          </div>
          <div className="flex flex-wrap gap-x-6 gap-y-2 font-mono text-[13px] uppercase">
            <a href="#how" className="cursor-pointer hover:text-acid">How</a>
            <a href="#services" className="cursor-pointer hover:text-acid">Services</a>
            <Link href="/track/RLY-K7F2Q9" className="cursor-pointer hover:text-acid">Sample track</Link>
            <Link href="/login" className="cursor-pointer hover:text-acid">Login</Link>
          </div>
        </div>
        <div className="container-x mt-8 border-t border-white/20 pt-5 font-mono text-[12px] uppercase text-white/45">
          © 2026 Relay GmbH — built as a portfolio demo
        </div>
      </footer>
    </div>
  );
}
