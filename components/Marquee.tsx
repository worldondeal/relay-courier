/** Live-feel ticker. CSS marquee: pauses on hover, static under reduced motion. */
export default function Marquee({
  items,
  label = "Live",
}: {
  items: string[];
  label?: string;
}) {
  const row = [...items, ...items]; // duplicated for seamless -50% loop

  return (
    <div
      className="marquee relative flex items-stretch overflow-hidden border-y-[3px] border-ink bg-ink text-white"
      role="marquee"
      aria-label={`${label} feed`}
    >
      <span className="z-10 flex shrink-0 items-center gap-2 border-r-[3px] border-white/30 bg-orange px-4 font-mono text-[12px] font-bold uppercase tracking-widest text-white">
        <span className="inline-block h-2 w-2 bg-white" aria-hidden="true" />
        {label}
      </span>
      <div className="flex min-w-0 flex-1 items-center overflow-hidden py-2.5">
        <div className="marquee-track">
          {row.map((item, i) => (
            <span
              key={i}
              className="mx-6 font-mono text-[13px] uppercase tracking-wide text-white/90"
            >
              {item}
              <span className="ml-6 text-acid" aria-hidden="true">
                ◆
              </span>
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
