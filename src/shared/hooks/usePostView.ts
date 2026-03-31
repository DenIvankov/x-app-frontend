import { useEffect, useRef, useState } from "react";
import { countPostView } from "@/shared/api/postViewsApi";

const VIEW_THRESHOLD = 0.5;
const VIEW_DELAY_MS = 700;

// One post -> one view per browser session (until page reload).
const viewedPosts = new Set<string>();

export function usePostView(postId: string) {
  const targetRef = useRef<HTMLDivElement | null>(null);
  const [serverViewsCount, setServerViewsCount] = useState<number | null>(null);

  useEffect(() => {
    if (!postId || viewedPosts.has(postId)) return;

    let isCancelled = false;
    let isVisibleEnough = false;
    let viewDelayTimer: ReturnType<typeof setTimeout> | null = null;

    const node = targetRef.current;
    if (!node) return;

    const sendView = async () => {
      if (isCancelled || viewedPosts.has(postId)) return;
      viewedPosts.add(postId);

      try {
        const payload = await countPostView(postId);
        if (!isCancelled && typeof payload?.viewsCount === "number") {
          setServerViewsCount(payload.viewsCount);
        }
      } catch {
        // Silent fail for MVP: view tracking must not break UI.
      }
    };

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        isVisibleEnough = Boolean(
          entry?.isIntersecting && entry.intersectionRatio >= VIEW_THRESHOLD,
        );

        if (isVisibleEnough) {
          if (!viewDelayTimer) {
            viewDelayTimer = setTimeout(() => {
              if (isVisibleEnough) {
                void sendView();
              }
            }, VIEW_DELAY_MS);
          }
          return;
        }

        if (viewDelayTimer) {
          clearTimeout(viewDelayTimer);
          viewDelayTimer = null;
        }
      },
      { threshold: VIEW_THRESHOLD },
    );

    observer.observe(node);

    return () => {
      isCancelled = true;
      observer.disconnect();
      if (viewDelayTimer) {
        clearTimeout(viewDelayTimer);
      }
    };
  }, [postId]);

  return { targetRef, serverViewsCount };
}
