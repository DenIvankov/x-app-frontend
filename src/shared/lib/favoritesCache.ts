import { type QueryClient } from "@tanstack/react-query";
import { getPostsControllerFindAllPostsQueryKey } from "@/shared/api/generated/karateAPI";
import { FAVORITE_POSTS_QUERY_KEY } from "@/shared/api/favoritesApi";

type UnknownRecord = Record<string, unknown>;

function updatePostInCollection(
  items: unknown,
  postId: number,
  favorited: boolean,
  removeUnfavorited = false,
) {
  if (!Array.isArray(items)) return items;

  const updated = items.map((item) => {
    if (!item || typeof item !== "object") return item;
    const entity = item as UnknownRecord;
    return entity.id === postId
      ? { ...entity, currentUserFavorited: favorited }
      : entity;
  });

  if (!removeUnfavorited) return updated;
  return updated.filter((item) => {
    if (!item || typeof item !== "object") return true;
    const entity = item as UnknownRecord;
    if (entity.id !== postId) return true;
    return entity.currentUserFavorited !== false;
  });
}

function updateSinglePostShape(data: unknown, postId: number, favorited: boolean) {
  if (!data || typeof data !== "object") return data;

  const payload = data as UnknownRecord;
  if (payload.id === postId) {
    return { ...payload, currentUserFavorited: favorited };
  }

  if (payload.post && typeof payload.post === "object") {
    const postEntity = payload.post as UnknownRecord;
    if (postEntity.id === postId) {
      return { ...payload, post: { ...postEntity, currentUserFavorited: favorited } };
    }
  }

  return data;
}

function patchAnyQueryData(
  oldData: unknown,
  postId: number,
  favorited: boolean,
  removeUnfavoritedFromList = false,
) {
  if (Array.isArray(oldData)) {
    return updatePostInCollection(
      oldData,
      postId,
      favorited,
      removeUnfavoritedFromList,
    );
  }

  if (!oldData || typeof oldData !== "object") return oldData;

  const container = oldData as UnknownRecord;
  if (Array.isArray(container.data)) {
    return {
      ...container,
      data: updatePostInCollection(
        container.data,
        postId,
        favorited,
        removeUnfavoritedFromList,
      ),
    };
  }

  if (container.data && typeof container.data === "object") {
    return {
      ...container,
      data: updateSinglePostShape(container.data, postId, favorited),
    };
  }

  if (Array.isArray(container.posts)) {
    return {
      ...container,
      posts: updatePostInCollection(
        container.posts,
        postId,
        favorited,
        removeUnfavoritedFromList,
      ),
    };
  }

  return updateSinglePostShape(oldData, postId, favorited);
}

export function syncFavoriteInCaches(
  queryClient: QueryClient,
  postId: number,
  favorited: boolean,
) {
  queryClient.setQueryData(getPostsControllerFindAllPostsQueryKey(), (old: unknown) =>
    patchAnyQueryData(old, postId, favorited),
  );

  queryClient.setQueriesData(
    {
      predicate: (query) =>
        typeof query.queryKey?.[0] === "string" &&
        query.queryKey[0].startsWith("/posts/"),
    },
    (old: unknown) => patchAnyQueryData(old, postId, favorited),
  );

  queryClient.setQueryData(FAVORITE_POSTS_QUERY_KEY, (old: unknown) =>
    patchAnyQueryData(old, postId, favorited, true),
  );
}
