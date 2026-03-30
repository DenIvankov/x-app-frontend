import { useEffect, useState } from "react";

interface UseHeadroomOptions {
  offset?: number;
  upTolerance?: number;
  downTolerance?: number;
}

export function useHeadroom({
  offset = 64,
  upTolerance = 10,
  downTolerance = 12,
}: UseHeadroomOptions = {}) {
  const [isPinned, setIsPinned] = useState(true);

  useEffect(() => {
    let lastY = window.scrollY;
    let ticking = false;

    const update = () => {
      ticking = false;

      const currentY = window.scrollY;
      const delta = currentY - lastY;
      const absDelta = Math.abs(delta);

      if (currentY <= offset) {
        setIsPinned(true);
        lastY = currentY;
        return;
      }

      if (delta > 0 && absDelta >= downTolerance) {
        setIsPinned(false);
        lastY = currentY;
        return;
      }

      if (delta < 0 && absDelta >= upTolerance) {
        setIsPinned(true);
      }

      lastY = currentY;
    };

    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(update);
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [offset, upTolerance, downTolerance]);

  return isPinned;
}

