import React from 'react';

type ModuleImporter<T extends React.ComponentType<any>> = () => Promise<{ default: T }>;

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const isChunkLoadError = (err: unknown): boolean => {
  const message =
    err instanceof Error
      ? err.message
      : typeof err === 'string'
        ? err
        : String(err ?? '');
  return (
    message.includes('Failed to fetch dynamically imported module') ||
    message.includes('Importing a module script failed') ||
    message.includes('error loading dynamically imported module') ||
    message.includes('Outdated Optimize Dep') ||
    message.includes('ChunkLoadError')
  );
};

/**
 * Wraps React.lazy with automatic retry and backoff so transient dev-server
 * transforms or stale production chunk hashes recover cleanly without crashing.
 */
export function lazyWithRetry<T extends React.ComponentType<any>>(
  importer: ModuleImporter<T>,
  retries = 3
): React.LazyExoticComponent<T> {
  return React.lazy(async () => {
    let lastError: unknown;
    for (let attempt = 0; attempt <= retries; attempt++) {
      try {
        return await importer();
      } catch (err) {
        lastError = err;
        if (attempt < retries && isChunkLoadError(err)) {
          await sleep(300 * (attempt + 1));
          continue;
        }
        break;
      }
    }
    throw lastError;
  });
}

/**
 * Safely prefetches lazy chunks in small staggered batches with full error
 * swallowing so background preloading never triggers unhandled rejections
 * or floods the dev server with concurrent module transforms.
 */
export function prefetchModulesSafely(
  importers: Array<() => Promise<unknown>>,
  concurrency = 2
): void {
  // In Vite dev mode, sections hydrate cleanly on demand via IntersectionObserver.
  // Avoid firing a burst of speculative raw-TSX transforms on first scroll.
  if ((import.meta as any)?.env?.DEV) {
    return;
  }

  let index = 0;
  const runNext = () => {
    if (index >= importers.length) return;
    const batch = importers.slice(index, index + concurrency);
    index += concurrency;

    Promise.allSettled(
      batch.map((load) =>
        Promise.resolve()
          .then(() => load())
          .catch(() => undefined)
      )
    ).finally(() => {
      if (index < importers.length) {
        setTimeout(runNext, 120);
      }
    });
  };

  runNext();
}
