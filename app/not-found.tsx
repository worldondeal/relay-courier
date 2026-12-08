import Link from "next/link";

export default function NotFound() {
  return (
    <main className="container-x flex min-h-dvh flex-col items-start justify-center py-16">
      <p className="font-mono text-[13px] font-bold uppercase tracking-widest text-orange">
        404 — off route
      </p>
      <h1 className="mt-4 max-w-[14ch] text-[clamp(2.5rem,8vw,5.5rem)] font-black uppercase leading-[0.88]">
        This parcel <span className="bg-ink px-2 text-acid">went missing.</span>
      </h1>
      <div className="mt-9 flex flex-wrap gap-3">
        <Link href="/" className="btn">
          Back to base
        </Link>
        <Link href="/login" className="btn btn-ghost">
          Panel login
        </Link>
      </div>
    </main>
  );
}
