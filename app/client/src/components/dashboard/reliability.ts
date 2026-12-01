// Coalesce callers until a request settles; a failure must never poison the next poll.
export function singleFlight<T>(request: () => Promise<T>): () => Promise<T> {
  let pending: Promise<T> | undefined;
  return () => {
    if (!pending) {
      pending = request().finally(() => { pending = undefined; });
    }
    return pending;
  };
}
