import { useCallback, useEffect, useRef, useState } from 'preact/hooks';

/** Live region for short confirmations ("Copiato!"). Always rendered so it is announced. */
export function Toast({ message }: { message: string | null }) {
  return (
    <div
      role="status"
      aria-live="polite"
      class="pointer-events-none fixed inset-x-0 bottom-6 z-50 flex justify-center px-4"
    >
      {message && (
        <div class="animate-toast rounded-full bg-ink px-4 py-2 text-sm font-semibold text-bg shadow-card">
          {message}
        </div>
      )}
    </div>
  );
}

/** `const toast = useToast(); toast.show('Copiato!'); return <>{toast.node}</>` */
export function useToast(duration = 2200) {
  const [message, setMessage] = useState<string | null>(null);
  const timer = useRef<number | undefined>(undefined);

  const show = useCallback(
    (text: string) => {
      setMessage(text);
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => setMessage(null), duration);
    },
    [duration],
  );

  useEffect(() => () => window.clearTimeout(timer.current), []);

  return { show, node: <Toast message={message} /> };
}
