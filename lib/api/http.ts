export class SourceError extends Error {
  constructor(
    public source: string,
    message: string,
    public status?: number,
  ) {
    super(`${source}: ${message}`);
    this.name = "SourceError";
  }
}

export interface HttpOptions {
  timeoutMs?: number;
  retries?: number;
  backoffMs?: number;
  fetchImpl?: typeof fetch; // injected by tests
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** GET JSON with a timeout. Retries network errors, 429 and 5xx only. */
export async function getJson(source: string, url: string, opts: HttpOptions = {}): Promise<unknown> {
  const { timeoutMs = 10_000, retries = 2, backoffMs = 500, fetchImpl = fetch } = opts;
  for (let attempt = 0; ; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    let wait = backoffMs * 2 ** attempt;
    let failure: SourceError;
    try {
      const res = await fetchImpl(url, { signal: controller.signal });
      if (res.ok) return await res.json();
      failure = new SourceError(source, `HTTP ${res.status}`, res.status);
      if (res.status !== 429 && res.status < 500) throw failure;
      const after = Number(res.headers.get("retry-after"));
      if (after > 0) wait = Math.min(after * 1000, 10_000);
    } catch (err) {
      if (err instanceof SourceError && err.status && err.status !== 429 && err.status < 500) throw err;
      failure =
        err instanceof SourceError
          ? err
          : new SourceError(source, controller.signal.aborted ? "request timed out" : (err as Error).message);
    } finally {
      clearTimeout(timer);
    }
    if (attempt >= retries) throw failure;
    await sleep(wait);
  }
}

/** Run tasks with a concurrency limit. A failed item becomes null, not zero. */
export async function mapLimit<T, R>(
  items: T[],
  limit: number,
  fn: (item: T) => Promise<R>,
): Promise<{ results: (R | null)[]; failed: number }> {
  const results: (R | null)[] = new Array(items.length).fill(null);
  let next = 0;
  let failed = 0;
  const worker = async () => {
    while (next < items.length) {
      const i = next++;
      try {
        results[i] = await fn(items[i]);
      } catch {
        failed++;
      }
    }
  };
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
  return { results, failed };
}
