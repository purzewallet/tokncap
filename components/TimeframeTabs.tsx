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
    <div className="flex rounded-lg border border-border p-0.5" role="group" aria-label="Timeframe">
      {options.map((t) => (
        <button
          key={t}
          onClick={() => onChange(t)}
          aria-pressed={t === value}
          className={`rounded-md px-2.5 py-1 text-sm ${t === value ? "bg-primary font-semibold text-background" : "text-textMuted"}`}
        >
          {t === "max" ? "Max" : t}
        </button>
      ))}
    </div>
  );
}
