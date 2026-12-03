import { useCallback, useState } from 'preact/hooks';
import type { DateParts, PlaceLookup } from '@fiscometro/calc-core';
import { loadPlaceLookup } from './places-client';

/**
 * The comuni / stati esteri list, parsed on demand: call `ensure` when the user reaches a
 * field that needs it (focus, example button). The page prefetches the file, so it is usually
 * already downloaded; parsing it only on interaction keeps page load free of long tasks.
 * The data never leaves the browser.
 */
export function usePlaces(url: string) {
  const [lookup, setLookup] = useState<PlaceLookup | null>(null);
  const [failed, setFailed] = useState(false);

  const ensure = useCallback(() => {
    loadPlaceLookup(url)
      .then((l) => {
        setLookup(l);
        setFailed(false);
      })
      .catch(() => setFailed(true));
  }, [url]);

  return { lookup, failed, ensure };
}

/** Today's date on the user's device. */
export function today(): DateParts {
  const d = new Date();
  return { year: d.getFullYear(), month: d.getMonth() + 1, day: d.getDate() };
}
