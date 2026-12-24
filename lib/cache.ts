export interface Cached<T> {
  value: T;
  updatedAt: number;
  stale: boolean;
  error: string | null;
}

/** TTL cache: shares in-flight requests and serves the last good value on failure. */
export function createCache<T>(ttlMs: number, now: () => number = Date.now) {
  const store = new Map<string, { value: T; updatedAt: number }>();
  const inflight = new Map<string, Promise<Cached<T>>>();

  return function get(key: string, load: () => Promise<T>, force = false): Promise<Cached<T>> {
    const hit = store.get(key);
    if (!force && hit && now() - hit.updatedAt < ttlMs) {
      return Promise.resolve({ ...hit, stale: false, error: null });
    }
    const running = inflight.get(key);
    if (running) return running;

    const request = load()
      .then((value) => {
        const entry = { value, updatedAt: now() };
        store.set(key, entry);
        return { ...entry, stale: false, error: null };
      })
      .catch((err: Error) => {
        if (!hit) throw err;
        return { ...hit, stale: true, error: err.message };
      })
      .finally(() => inflight.delete(key));
    inflight.set(key, request);
    return request;
  };
}
