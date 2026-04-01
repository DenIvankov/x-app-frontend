import { useQuery } from "@tanstack/react-query";
import {
  getTrendingHashtags,
  TRENDING_HASHTAGS_QUERY_KEY,
} from "@/shared/api/hashtagsApi";

type TrendsProps = {
  onTagClick?: (tag: string) => void;
  activeTag?: string | null;
};

export function Trends({ onTagClick, activeTag }: TrendsProps) {
  const { data, isLoading, isError } = useQuery({
    queryKey: [...TRENDING_HASHTAGS_QUERY_KEY, 3, 6],
    queryFn: () => getTrendingHashtags(3, 6),
  });

  const items = (data?.items ?? []).slice(0, 3);

  return (
    <div className="theme-surface-gray rounded-2xl p-4 mb-4">
      <h3 className="text-[21px] leading-9 font-bold tracking-tight mb-3">
        Trending hashtags
      </h3>

      {isLoading && (
        <p className="text-sm text-neutral-500 dark:text-neutral-400">
          Loading trends...
        </p>
      )}

      {isError && (
        <p className="text-sm text-red-500">Failed to load trends.</p>
      )}

      {!isLoading && !isError && items.length === 0 && (
        <p className="text-sm text-neutral-500 dark:text-neutral-400">
          No trends yet.
        </p>
      )}

      {!isLoading &&
        !isError &&
        items.map((item) => (
          <TrendItem
            key={item.id}
            tag={item.name}
            count={item.postsCount}
            isActive={activeTag === item.name}
            onClick={onTagClick}
          />
        ))}
    </div>
  );
}

function TrendItem({
  tag,
  count,
  isActive,
  onClick,
}: {
  tag: string;
  count: number;
  isActive: boolean;
  onClick?: (tag: string) => void;
}) {
  return (
    <button
      type="button"
      className={`w-full py-2 x-hover-row px-0 rounded cursor-pointer text-left text-[15px] leading-5 font-semibold ${isActive ? "text-sky-500" : ""}`}
      onClick={() => onClick?.(tag)}
    >
      <div>#{tag}</div>
      <div className="text-xs font-normal text-neutral-500 dark:text-neutral-400">
        {count} posts
      </div>
    </button>
  );
}
