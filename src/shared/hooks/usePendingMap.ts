import { useState } from "react";

export function usePendingMap() {
  const [pendingMap, setPendingMap] = useState<Record<number, boolean>>({});

  const setPending = (id: number, pending: boolean) => {
    setPendingMap((prev) => {
      if (pending) return { ...prev, [id]: true };
      const next = { ...prev };
      delete next[id];
      return next;
    });
  };

  return {
    pendingMap,
    setPending,
  };
}
