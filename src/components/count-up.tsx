import { useEffect, useRef, useState } from "react";
import { motionReduced } from "@/lib/motion";

// Counts from the previous value (or 0) up to `value`. Skipped when motion is reduced.
export function useCountUp(value: number, duration = 900): number {
  const [shown, setShown] = useState(value);
  const from = useRef(0);
  const first = useRef(true);
  useEffect(() => {
    if (motionReduced()) {
      setShown(value);
      return;
    }
    const start = first.current ? 0 : from.current;
    first.current = false;
    const t0 = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      const p = Math.min(1, (now - t0) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      const next = start + (value - start) * eased;
      from.current = next;
      setShown(next);
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value, duration]);
  return shown;
}

export function CountUp({ value, duration = 900 }: { value: number; duration?: number }) {
  return <>{Math.round(useCountUp(value, duration)).toLocaleString()}</>;
}
