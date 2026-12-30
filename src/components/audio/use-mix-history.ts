"use client";

import { useEffect, useRef } from "react";

/**
 * Records processing changes (EQ, dynamics, FX, sends, automation...) for undo.
 * Changes are grouped: a slider drag becomes one step once it settles.
 * Bumping `epoch` accepts the current value without recording it (restore/undo).
 */
export function useMixHistory<T>(value: T, epoch: number, record: (previous: T) => void) {
  const key = JSON.stringify(value);
  const base = useRef({ key, value, epoch });
  const latest = useRef({ key, value });
  latest.current = { key, value };
  const recordRef = useRef(record);
  recordRef.current = record;

  useEffect(() => {
    if (epoch !== base.current.epoch) {
      base.current = { ...latest.current, epoch };
      return;
    }
    if (key === base.current.key) return;
    const timer = window.setTimeout(() => {
      recordRef.current(base.current.value);
      base.current = { ...latest.current, epoch: base.current.epoch };
    }, 450);
    return () => window.clearTimeout(timer);
  }, [key, epoch]);

  /** A change still waiting to be recorded, so Undo never skips it. */
  return function takePending(): T | null {
    if (latest.current.key === base.current.key) return null;
    const previous = base.current.value;
    base.current = { ...latest.current, epoch: base.current.epoch };
    return previous;
  };
}
