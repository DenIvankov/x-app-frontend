function FeedSkeletonItem() {
  return (
    <div className="flex gap-3 p-4 border-b x-divider">
      <div className="h-10 w-10 rounded-full x-skeleton" />
      <div className="flex-1">
        <div className="flex items-center gap-2">
          <div className="h-4 w-28 rounded-full x-skeleton" />
          <div className="h-4 w-16 rounded-full x-skeleton" />
          <div className="h-4 w-8 rounded-full x-skeleton" />
        </div>
        <div className="mt-3 space-y-2">
          <div className="h-3 w-[95%] rounded-full x-skeleton" />
          <div className="h-3 w-[74%] rounded-full x-skeleton" />
          <div className="h-3 w-[58%] rounded-full x-skeleton" />
        </div>
        <div className="mt-3 h-40 w-full rounded-2xl x-skeleton" />
        <div className="mt-3 flex items-center justify-between">
          <div className="h-5 w-12 rounded-full x-skeleton" />
          <div className="h-5 w-12 rounded-full x-skeleton" />
          <div className="h-5 w-12 rounded-full x-skeleton" />
          <div className="h-5 w-12 rounded-full x-skeleton" />
        </div>
      </div>
    </div>
  );
}

export function HomeFeedSkeleton() {
  return (
    <div aria-hidden>
      {Array.from({ length: 4 }).map((_, index) => (
        <FeedSkeletonItem key={index} />
      ))}
    </div>
  );
}
