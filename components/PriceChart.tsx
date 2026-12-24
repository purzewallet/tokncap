"use client";

import { faChartColumn, faChartLine, faChartSimple, faEraser, faExpand, faGaugeHigh, faRulerHorizontal, faSquareRootVariable, faWaveSquare } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import type { IChartApi, IPriceLine, ISeriesApi, UTCTimestamp } from "lightweight-charts";
import { useEffect, useRef, useState } from "react";
import { useTheme } from "../context/ThemeContext";
import { ema, rsi, sma } from "../lib/indicators";
import type { Candle } from "../types";
import { useConfig } from "./Providers";

const fmt = (v: number) => new Intl.NumberFormat("en-US", { maximumSignificantDigits: 4 }).format(v);
// The library draws UTC; shift so the axis shows local time.
const local = (t: number) => (t - new Date(t * 1000).getTimezoneOffset() * 60) as UTCTimestamp;

const TOOLS = { sma: "SMA 20", ema: "EMA 50", vol: "Volume", rsi: "RSI 14", log: "Log" };
type Tool = keyof typeof TOOLS;
const ICONS = { sma: faWaveSquare, ema: faWaveSquare, vol: faChartColumn, rsi: faGaugeHigh, log: faSquareRootVariable };

/** Candle or line chart in BCH. `view` changes when the zoom should reset. */
export default function PriceChart({ candles, view }: { candles: Candle[]; view: string }) {
  const { config } = useConfig();
  const { theme } = useTheme();
  const box = useRef<HTMLDivElement>(null);
  const api = useRef<{ chart: IChartApi; main: ISeriesApi<"Candlestick"> | ISeriesApi<"Line">; lines: IPriceLine[] } | null>(null);
  const range = useRef<{ view: string; from: number; to: number } | null>(null);
  const [type, setType] = useState<"candles" | "line">("candles");
  const [on, setOn] = useState<Record<Tool, boolean>>({ sma: false, ema: false, vol: true, rsi: false, log: false });
  const [levels, setLevels] = useState<number[]>([]);
  const [drawing, setDrawing] = useState(false);
  const drawingRef = useRef(false);
  drawingRef.current = drawing;
  const [hover, setHover] = useState<Candle | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    let dead = false;
    let chart: IChartApi | null = null;
    import("lightweight-charts")
      .then(({ createChart, ColorType, CrosshairMode }) => {
        if (dead || !box.current) return;
        const c = config.colors[theme];
        chart = createChart(box.current, {
          autoSize: true,
          layout: { background: { type: ColorType.Solid, color: "transparent" }, textColor: c.textMuted },
          grid: { vertLines: { color: c.border }, horzLines: { color: c.border } },
          crosshair: { mode: CrosshairMode.Normal },
          rightPriceScale: { borderColor: c.border, mode: on.log ? 1 : 0, scaleMargins: { top: 0.05, bottom: on.rsi ? 0.45 : on.vol ? 0.25 : 0.05 } },
          timeScale: { borderColor: c.border, timeVisible: true },
          handleScroll: { vertTouchDrag: false }, // let the page scroll on phones
        });
        const last = candles[candles.length - 1].close;
        const priceFormat = { type: "custom" as const, formatter: fmt, minMove: 10 ** (Math.floor(Math.log10(last)) - 4) };
        const times = candles.map((k) => local(k.time));
        const closes = candles.map((k) => k.close);

        let main: ISeriesApi<"Candlestick"> | ISeriesApi<"Line">;
        if (type === "candles") {
          main = chart.addCandlestickSeries({ upColor: c.up, downColor: c.down, wickUpColor: c.up, wickDownColor: c.down, borderVisible: false, priceFormat });
          main.setData(candles.map((k, i) => ({ time: times[i], open: k.open, high: k.high, low: k.low, close: k.close })));
        } else {
          main = chart.addLineSeries({ color: c.primary, lineWidth: 2, priceFormat });
          main.setData(closes.map((value, i) => ({ time: times[i], value })));
        }

        const overlay = (values: (number | null)[], color: string, priceScaleId = "right") => {
          const s = chart!.addLineSeries({ color, lineWidth: 1, priceScaleId, priceLineVisible: false, lastValueVisible: false, ...(priceScaleId === "right" ? { priceFormat } : {}) });
          s.setData(values.flatMap((value, i) => (value === null ? [] : [{ time: times[i], value }])));
          return s;
        };
        if (on.sma) overlay(sma(closes, 20), "#F59E0B");
        if (on.ema) overlay(ema(closes, 50), "#06B6D4");
        if (on.vol) {
          const vol = chart.addHistogramSeries({ priceScaleId: "vol", priceLineVisible: false, lastValueVisible: false });
          vol.setData(candles.map((k, i) => ({ time: times[i], value: k.volumeBch, color: (k.close >= k.open ? c.up : c.down) + "80" })));
          chart.priceScale("vol").applyOptions({ scaleMargins: on.rsi ? { top: 0.57, bottom: 0.27 } : { top: 0.8, bottom: 0 } });
        }
        if (on.rsi) {
          const s = overlay(rsi(closes), c.accent, "rsi");
          chart.priceScale("rsi").applyOptions({ scaleMargins: { top: 0.76, bottom: 0.02 } });
          for (const price of [30, 70]) s.createPriceLine({ price, color: c.textMuted, lineStyle: 2, lineWidth: 1, axisLabelVisible: false, title: "" });
        }

        chart.subscribeCrosshairMove((p) => setHover(p.time === undefined ? null : (candles[times.indexOf(p.time as UTCTimestamp)] ?? null)));
        chart.subscribeClick((p) => {
          if (!drawingRef.current || !p.point) return;
          const price = main.coordinateToPrice(p.point.y);
          if (price === null || price <= 0) return;
          setLevels((l) => [...l, price]);
          setDrawing(false);
        });

        // Keep the user's zoom across data refreshes and tool changes.
        if (range.current?.view === view) chart.timeScale().setVisibleRange({ from: range.current.from as UTCTimestamp, to: range.current.to as UTCTimestamp });
        else chart.timeScale().fitContent();
        api.current = { chart, main, lines: [] };
        setLevels((l) => [...l]); // redraw saved levels
      })
      .catch(() => setError(true));
    return () => {
      dead = true;
      const r = chart?.timeScale().getVisibleRange();
      if (r) range.current = { view, from: r.from as number, to: r.to as number };
      api.current = null;
      chart?.remove();
    };
  }, [candles, view, type, on, theme, config]);

  useEffect(() => {
    const a = api.current;
    if (!a) return;
    a.lines.forEach((l) => a.main.removePriceLine(l));
    a.lines = levels.map((price) => a.main.createPriceLine({ price, color: config.colors[theme].primary, lineWidth: 1, lineStyle: 0, axisLabelVisible: true, title: "" }));
  }, [levels, config, theme]);

  const k = hover ?? candles[candles.length - 1];
  const chip = (active: boolean) => `h-8 whitespace-nowrap rounded-md border px-1 text-[11px] md:px-3 md:text-xs ${active ? "border-primary text-primary" : "border-border text-textMuted"}`;

  if (error) return <p className="p-8 text-center text-sm text-textMuted">The chart could not be loaded. Reload the page.</p>;
  return (
    <div className="space-y-1">
      <div className="grid grid-cols-4 gap-1 md:flex md:flex-wrap">
        <button className={chip(false)} onClick={() => setType(type === "candles" ? "line" : "candles")}><FontAwesomeIcon icon={type === "candles" ? faChartSimple : faChartLine} className="mr-1" />{type === "candles" ? "Candles" : "Line"}</button>
        {(Object.keys(TOOLS) as Tool[]).map((t) => (
          <button key={t} className={chip(on[t])} aria-pressed={on[t]} onClick={() => setOn({ ...on, [t]: !on[t] })}><FontAwesomeIcon icon={ICONS[t]} className="mr-1" />{TOOLS[t]}</button>
        ))}
        <button className={chip(drawing)} aria-pressed={drawing} onClick={() => setDrawing(!drawing)}><FontAwesomeIcon icon={faRulerHorizontal} className="mr-1" />{drawing ? "Tap a price" : "Add level"}</button>
        {levels.length > 0 && <button className={chip(false)} onClick={() => setLevels([])}><FontAwesomeIcon icon={faEraser} className="mr-1" />Clear levels</button>}
        <button className={chip(false)} onClick={() => api.current?.chart.timeScale().fitContent()}><FontAwesomeIcon icon={faExpand} className="mr-1" />Reset zoom</button>
      </div>
      <p className="text-[11px] leading-tight text-textMuted">
        O {fmt(k.open)} H {fmt(k.high)} L {fmt(k.low)} C {fmt(k.close)} BCH, vol {fmt(k.volumeBch)}, trades {k.trades}
      </p>
      <div ref={box} className={`w-full md:h-96 ${on.rsi ? "h-80" : "h-64"}`} />
    </div>
  );
}
