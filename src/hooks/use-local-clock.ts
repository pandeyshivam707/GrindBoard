"use client";

import { useSyncExternalStore } from "react";
import { localDateKey } from "@/lib/calculations/dates";

function subscribe(onChange: () => void) {
  const timer = window.setInterval(onChange, 30_000);
  window.addEventListener("focus", onChange);
  document.addEventListener("visibilitychange", onChange);
  return () => {
    window.clearInterval(timer);
    window.removeEventListener("focus", onChange);
    document.removeEventListener("visibilitychange", onChange);
  };
}

const snapshot = () => `${localDateKey()}T${new Date().getHours()}`;
const serverSnapshot = () => "";

export function useLocalClock() {
  const value = useSyncExternalStore(subscribe, snapshot, serverSnapshot);
  return { today: value.slice(0, 10), hour: Number(value.slice(11)) };
}
