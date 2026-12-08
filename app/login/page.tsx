import type { Metadata } from "next";
import Link from "next/link";
import LoginForm from "@/components/LoginForm";
import { getSessionUser, ROLE_HOME } from "@/lib/auth";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Panel login",
  robots: { index: false },
};

const DEMO = [
  { role: "Dispatch / Admin", email: "dispatch@relay.example", where: "/admin" },
  { role: "Driver", email: "kim@relay.example", where: "/driver" },
  { role: "Client", email: "studio@neugrafik.de", where: "/client" },
];

export default async function LoginPage() {
  const user = await getSessionUser();
  if (user) redirect(ROLE_HOME[user.role]);

  return (
    <main className="min-h-dvh bg-paper">
      <div className="container-x grid gap-10 py-12 lg:grid-cols-[1fr_0.9fr] lg:items-start">
        {/* left: pitch */}
        <section>
          <Link href="/" className="flex items-center gap-2.5" aria-label="Relay home">
            <span className="flex h-9 w-9 items-center justify-center border-[3px] border-ink bg-acid font-mono text-[16px] font-bold">
              R
            </span>
            <span className="font-mono text-[14px] font-bold uppercase tracking-widest">
              Relay <span className="text-blue">/</span> Panels
            </span>
          </Link>

          <h1 className="mt-10 text-[clamp(2.6rem,7vw,5rem)] font-black uppercase leading-[0.9]">
            Three roles.
            <br />
            <span className="bg-ink px-3 text-acid">One dispatch.</span>
          </h1>
          <p className="mt-6 max-w-[44ch] text-[17px] leading-snug text-ink/80">
            Every panel is guarded server-side: drivers see their own runs,
            clients see their own bookings, dispatch sees the whole city.
          </p>

          <div className="mt-9 grid gap-3">
            {DEMO.map((d) => (
              <div
                key={d.email}
                className="flex flex-wrap items-center justify-between gap-3 border-2 border-ink bg-white px-4 py-3"
              >
                <div>
                  <p className="font-mono text-[12px] font-bold uppercase tracking-wider text-blue">
                    {d.role} → {d.where}
                  </p>
                  <p className="mt-1 font-mono text-[14.5px] font-bold">{d.email}</p>
                </div>
                <p className="font-mono text-[13.5px] text-mute">relay2026</p>
              </div>
            ))}
          </div>
        </section>

        {/* right: form card */}
        <section className="border-[3px] border-ink bg-white p-6 shadow-[8px_8px_0_var(--color-ink)] lg:sticky lg:top-8">
          <p className="font-mono text-[12px] font-bold uppercase tracking-[0.18em] text-orange">
            ▪ Restricted area
          </p>
          <h2 className="mt-3 text-[30px] font-black uppercase leading-none">Sign in</h2>
          <div className="mt-6">
            <LoginForm />
          </div>
          <p className="mt-5 border-t-2 border-ink pt-4 font-mono text-[12.5px] leading-relaxed text-mute">
            Sessions are SQLite-backed, HttpOnly cookies. Passwords stored as
            scrypt hashes. Public tracking needs no account.
          </p>
        </section>
      </div>
    </main>
  );
}
