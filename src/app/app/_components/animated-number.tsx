"use client";

import { useEffect, useRef, useState } from "react";

const DURATION = 700;

/**
 * Counts from the old value to the new one, so it is clear which totals a decision
 * changed. Lands at once under reduced motion. Screen readers get only the final value.
 */
export function AnimatedNumber({
  value,
  format = String,
}: {
  value: number;
  format?: (value: number) => string;
}) {
  const [shown, setShown] = useState(value);
  const latest = useRef(value);

  useEffect(() => {
    const from = latest.current;
    if (from === value) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let start: number | null = null;
    let frame = requestAnimationFrame(function step(now) {
      start ??= now;
      const t = still ? 1 : Math.min((now - start) / DURATION, 1);
      const next = t === 1 ? value : Math.round(from + (value - from) * (1 - (1 - t) ** 4));
      latest.current = next;
      setShown(next);
      if (t < 1) frame = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(frame);
  }, [value]);

  return (
    <>
      <span aria-hidden="true">{format(shown)}</span>
      <span className="sr-only">{format(value)}</span>
    </>
  );
}
