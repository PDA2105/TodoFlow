import { useEffect, useState } from 'react';

/**
 * Single app-level timer (1000ms) for clock, overdue checks, and countdowns.
 * Prevents per-row setInterval leaks.
 */
export function useGlobalTicker(intervalMs = 1000): number {
  const [now, setNow] = useState<number>(() => Date.now());

  useEffect(() => {
    const id = window.setInterval(() => {
      setNow(Date.now());
    }, intervalMs);

    return () => {
      window.clearInterval(id);
    };
  }, [intervalMs]);

  return now;
}
