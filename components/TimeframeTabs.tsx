import type { Timeframe } from "../types";

export default function TimeframeTabs({
  options,
  value,
  onChange,
}: {
  options: Timeframe[];
  value: Timeframe;
  onChange: (t: Timeframe) => void;
}) {
  return (
    <div className="flex w-full rounded-lg border border-border p-0.5 md:w-auto" role="group" aria-label="Timeframe">
      {options.map((t) => (
        <button
          key={t}
          onClick={() => onChange(t)}
          aria-pressed={t === value}
          className={`h-8 flex-1 rounded-md text-sm md:px-2.5 md:h-7 md:flex-none ${t === value ? "bg-primary font-semibold text-background" : "text-textMuted"}`}
        >
          {t === "max" ? "Max" : t}
        </button>
      ))}
    </div>
  );
}
