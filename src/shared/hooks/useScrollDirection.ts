import { useEffect, useState } from "react";

interface UseScrollDirectionOptions {
  enabled?: boolean;
  threshold?: number;
  topOffset?: number;
}

export function useScrollDirection({
  enabled = true,
  threshold = 10,
  topOffset = 0,
}: UseScrollDirectionOptions = {}) {
  const [direction, setDirection] = useState<"up" | "down">("up");

  useEffect(() => {
    if (!enabled) {
      setDirection("up");
      return;
    }

    let lastScrollY = window.scrollY;

    const onScroll = () => {
      const scrollY = window.scrollY;

      if (scrollY <= topOffset) {
        setDirection((prev) => (prev === "up" ? prev : "up"));
        lastScrollY = scrollY;
        return;
      }

      // Ignore tiny jitter to keep animation smooth.
      if (Math.abs(scrollY - lastScrollY) < threshold) return;

      if (scrollY > lastScrollY) {
        setDirection("down");
      } else {
        setDirection("up");
      }

      lastScrollY = scrollY;
    };

    window.addEventListener("scroll", onScroll, { passive: true });

    return () => {
      window.removeEventListener("scroll", onScroll);
    };
  }, [enabled, threshold, topOffset]);

  return direction;
}
