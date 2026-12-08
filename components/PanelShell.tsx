import Link from "next/link";
import { logout } from "@/app/actions";
import type { SessionUser } from "@/lib/auth";
import PanelNav, { type NavItem } from "./PanelNav";

const ROLE_BADGE: Record<string, string> = {
  admin: "bg-orange text-white",
  driver: "bg-blue text-white",
  client: "bg-acid text-ink",
};

export default function PanelShell({
  user,
  nav,
  children,
}: {
  user: SessionUser;
  nav: NavItem[];
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-dvh bg-paper">
      {/* black chrome */}
      <header className="border-b-[3px] border-ink bg-ink">
        <div className="container-x flex flex-col gap-3 py-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-center gap-4">
            <Link href="/" className="flex items-center gap-2.5" aria-label="Relay home">
              <span className="flex h-9 w-9 items-center justify-center border-2 border-white bg-acid font-mono text-[16px] font-bold text-ink">
                R
              </span>
              <span className="font-mono text-[13px] font-bold uppercase tracking-widest text-white">
                Relay <span className="text-white/50">//</span>{" "}
                <span className="text-acid">Dispatch</span>
              </span>
            </Link>
            <span className={`chip ${ROLE_BADGE[user.role]}`}>{user.role}</span>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <PanelNav items={nav} />
            <div className="flex items-center gap-3">
              <span className="hidden font-mono text-[12.5px] text-white/70 sm:inline">
                {user.name}
              </span>
              <form action={logout}>
                <button
                  type="submit"
                  className="cursor-pointer border-2 border-white px-3 py-1.5 font-mono text-[12.5px] font-bold uppercase tracking-wider text-white transition-none hover:bg-white hover:text-ink"
                >
                  Sign out
                </button>
              </form>
            </div>
          </div>
        </div>
      </header>

      <main className="container-x py-7">{children}</main>
    </div>
  );
}
