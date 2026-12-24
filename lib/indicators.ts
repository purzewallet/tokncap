/** All return one entry per input; null until there is enough history. */
export function sma(v: number[], n: number): (number | null)[] {
  let sum = 0;
  return v.map((x, i) => {
    sum += x - (i >= n ? v[i - n] : 0);
    return i >= n - 1 ? sum / n : null;
  });
}

/** Seeded with the SMA of the first n values. */
export function ema(v: number[], n: number): (number | null)[] {
  const k = 2 / (n + 1);
  let prev = 0;
  return v.map((x, i) => {
    if (i < n) prev += x / n;
    else prev += (x - prev) * k;
    return i >= n - 1 ? prev : null;
  });
}

/** Wilder's RSI. */
export function rsi(v: number[], n = 14): (number | null)[] {
  let up = 0;
  let down = 0;
  return v.map((x, i) => {
    if (i === 0) return null;
    const d = x - v[i - 1];
    const w = i <= n ? 1 / n : 0;
    up = w ? up + Math.max(d, 0) * w : (up * (n - 1) + Math.max(d, 0)) / n;
    down = w ? down + Math.max(-d, 0) * w : (down * (n - 1) + Math.max(-d, 0)) / n;
    if (i < n) return null;
    return up + down === 0 ? 50 : (100 * up) / (up + down);
  });
}
