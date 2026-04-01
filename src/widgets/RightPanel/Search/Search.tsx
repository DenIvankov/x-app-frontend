import { useMemo, useRef, useState, useEffect } from "react";
import { useNavigate } from "react-router";
import { IconSearch } from "@tabler/icons-react";
import { useQuery } from "@tanstack/react-query";
import type { Post } from "@/shared/api/model/post";
import type { User } from "@/shared/api/model/user";
import { axiosInstance } from "@/app/api/axiosInstance";
import { resolveApiAssetUrl } from "@/shared/lib/resolveApiAssetUrl";

const SEARCH_USERS_QUERY_KEY = ["search", "users"] as const;
const SEARCH_POSTS_QUERY_KEY = ["search", "posts"] as const;
const MAX_USERS = 4;
const MAX_POSTS = 4;

function normalize(value: string) {
  return value.trim().toLowerCase();
}

function shortContent(value: string, max = 90) {
  const normalized = value.replace(/\s+/g, " ").trim();
  if (normalized.length <= max) return normalized;
  return `${normalized.slice(0, max - 3)}...`;
}

async function fetchUsers() {
  const response = await axiosInstance.get<User[]>("/users");
  return Array.isArray(response.data) ? response.data : [];
}

async function fetchPosts() {
  const response = await axiosInstance.get<Post[]>("/posts");
  return Array.isArray(response.data) ? response.data : [];
}

export function Search() {
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const q = normalize(debouncedQuery);

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      setDebouncedQuery(query);
    }, 220);
    return () => {
      window.clearTimeout(timeout);
    };
  }, [query]);

  useEffect(() => {
    const handler = (event: MouseEvent) => {
      if (!containerRef.current) return;
      if (containerRef.current.contains(event.target as Node)) return;
      setIsOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => {
      document.removeEventListener("mousedown", handler);
    };
  }, []);

  const usersQuery = useQuery({
    queryKey: SEARCH_USERS_QUERY_KEY,
    queryFn: fetchUsers,
    enabled: q.length > 0,
    staleTime: 60_000,
  });

  const postsQuery = useQuery({
    queryKey: SEARCH_POSTS_QUERY_KEY,
    queryFn: fetchPosts,
    enabled: q.length > 0,
    staleTime: 60_000,
  });

  const filteredUsers = useMemo(() => {
    if (!q) return [];
    return (usersQuery.data ?? [])
      .filter((user) => {
        const name = normalize(user.name ?? "");
        const email = normalize(user.email ?? "");
        return name.includes(q) || email.includes(q);
      })
      .slice(0, MAX_USERS);
  }, [usersQuery.data, q]);

  const filteredPosts = useMemo(() => {
    if (!q) return [];
    return (postsQuery.data ?? [])
      .filter((post) => {
        const content = normalize(String(post.content ?? ""));
        return content.includes(q);
      })
      .slice(0, MAX_POSTS);
  }, [postsQuery.data, q]);

  const hasQuery = q.length > 0;
  const isLoading = usersQuery.isLoading || postsQuery.isLoading;
  const isError = usersQuery.isError || postsQuery.isError;
  const isEmpty = !isLoading && !isError && filteredUsers.length + filteredPosts.length === 0;

  return (
    <div className="relative w-full" ref={containerRef}>
      <IconSearch
        stroke={1.8}
        size={18}
        className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-neutral-500 dark:text-neutral-400"
      />
      <input
        className="x-search-input"
        placeholder="Search"
        value={query}
        onFocus={() => setIsOpen(true)}
        onChange={(event) => {
          setQuery(event.target.value);
          setIsOpen(true);
        }}
      />

      {isOpen && hasQuery && (
        <div className="absolute left-0 right-0 top-[calc(100%+8px)] z-30 max-h-[70vh] overflow-y-auto overflow-x-hidden rounded-2xl border border-neutral-200 bg-white shadow-xl dark:border-neutral-700 dark:bg-neutral-900">
          {isLoading && (
            <p className="px-4 py-3 text-sm text-neutral-500 dark:text-neutral-400">
              Searching...
            </p>
          )}

          {isError && (
            <p className="px-4 py-3 text-sm text-red-500">
              Failed to load search results.
            </p>
          )}

          {!isLoading && !isError && filteredUsers.length > 0 && (
            <div className="border-b x-divider">
              <p className="px-4 pb-1 pt-3 text-xs font-semibold uppercase tracking-wide text-neutral-500 dark:text-neutral-400">
                People
              </p>
              {filteredUsers.map((user) => {
                const avatarUrl = resolveApiAssetUrl(user.profile?.avatar);
                const handle = user.email?.split("@")[0] ?? `user${user.id}`;
                return (
                  <button
                    key={user.id}
                    type="button"
                    className="flex w-full items-center gap-3 px-4 py-2.5 text-left hover:bg-neutral-100 dark:hover:bg-neutral-800"
                    onClick={() => {
                      setIsOpen(false);
                      setQuery("");
                      setDebouncedQuery("");
                      navigate(`/Profile/${user.id}`);
                    }}
                  >
                    <div className="h-9 w-9 overflow-hidden rounded-full bg-neutral-200 dark:bg-neutral-700">
                      {avatarUrl ? (
                        <img
                          src={avatarUrl}
                          alt={user.name}
                          className="h-full w-full object-cover"
                        />
                      ) : null}
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold">{user.name}</p>
                      <p className="truncate text-xs text-neutral-500 dark:text-neutral-400">
                        @{handle}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {!isLoading && !isError && filteredPosts.length > 0 && (
            <div>
              <p className="px-4 pb-1 pt-3 text-xs font-semibold uppercase tracking-wide text-neutral-500 dark:text-neutral-400">
                Posts
              </p>
              {filteredPosts.map((post) => (
                <button
                  key={post.id}
                  type="button"
                  className="block w-full px-4 py-2.5 text-left hover:bg-neutral-100 dark:hover:bg-neutral-800"
                  onClick={() => {
                    setIsOpen(false);
                    setQuery("");
                    setDebouncedQuery("");
                    navigate(`/post/${post.id}`);
                  }}
                >
                  <p className="text-xs text-neutral-500 dark:text-neutral-400">
                    @{post.user?.email?.split("@")[0] ?? "user"}
                  </p>
                  <p className="mt-0.5 text-sm">{shortContent(String(post.content ?? ""))}</p>
                </button>
              ))}
            </div>
          )}

          {isEmpty && (
            <p className="px-4 py-3 text-sm text-neutral-500 dark:text-neutral-400">
              No results.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
