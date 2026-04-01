import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { IconChevronDown, IconX } from "@tabler/icons-react";
import {
  getSimulationStatus,
  SIMULATION_STATUS_QUERY_KEY,
  startSimulation,
  stopSimulation,
  type ActivityLevel,
  type SimulationConfig,
  type SimulationStatus,
  updateSimulationConfig,
} from "@/shared/api/simulationApi";

type Props = {
  open: boolean;
  onClose: () => void;
};

const ACTIVITY_OPTIONS: Array<{
  value: ActivityLevel;
  label: string;
  hint: string;
}> = [
  { value: "low", label: "Low", hint: "about 1 action in 2 minutes" },
  { value: "medium", label: "Medium", hint: "about 2 actions in 1 minute" },
  { value: "high", label: "High", hint: "about 4 actions in 30 seconds" },
  { value: "very_high", label: "Very high", hint: "about 6 actions in 15 seconds" },
];

function Toggle({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
}) {
  return (
    <label className="flex min-w-0 items-center justify-between gap-3 overflow-hidden rounded-lg px-2 py-1.5 transition-colors hover:bg-neutral-50 dark:hover:bg-neutral-900/60">
      <span className="min-w-0 truncate text-sm">{label}</span>
      <button
        type="button"
        onClick={() => onChange(!checked)}
        role="switch"
        aria-checked={checked}
        className={`flex h-6 w-11 shrink-0 items-center overflow-hidden rounded-full border p-[2px] transition-colors ${
          checked
            ? "border-sky-500 bg-sky-500"
            : "border-neutral-300 bg-neutral-200 dark:border-neutral-700 dark:bg-neutral-700"
        }`}
      >
        <span
          className={`h-5 w-5 rounded-full bg-white shadow-sm transition-[margin] ${
            checked ? "ml-auto" : "ml-0"
          }`}
        />
      </button>
    </label>
  );
}

export function SimulationSettingsPanel({ open, onClose }: Props) {
  const queryClient = useQueryClient();
  const { data, isLoading, isError } = useQuery({
    queryKey: SIMULATION_STATUS_QUERY_KEY,
    queryFn: getSimulationStatus,
    staleTime: 5000,
    enabled: open,
  });

  const [localConfig, setLocalConfig] = useState<SimulationConfig | null>(null);

  useEffect(() => {
    if (!data?.config) return;
    setLocalConfig(data.config);
  }, [data]);

  useEffect(() => {
    if (!open) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    };

    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKeyDown);

    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open, onClose]);

  const maxParticipantsAllowed = data?.maxParticipantsAllowed ?? 0;
  const participantsValue = useMemo(() => {
    if (!localConfig) return 0;
    return Math.min(localConfig.participantsMax, maxParticipantsAllowed);
  }, [localConfig, maxParticipantsAllowed]);

  const saveMutation = useMutation({
    mutationFn: updateSimulationConfig,
    onSuccess: (next) => {
      queryClient.setQueryData<SimulationStatus>(SIMULATION_STATUS_QUERY_KEY, next);
      setLocalConfig(next.config);
    },
  });

  const startMutation = useMutation({
    mutationFn: startSimulation,
    onSuccess: (next) => {
      queryClient.setQueryData<SimulationStatus>(SIMULATION_STATUS_QUERY_KEY, next);
      setLocalConfig(next.config);
    },
  });

  const stopMutation = useMutation({
    mutationFn: stopSimulation,
    onSuccess: (next) => {
      queryClient.setQueryData<SimulationStatus>(SIMULATION_STATUS_QUERY_KEY, next);
      setLocalConfig(next.config);
    },
  });

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center p-0 sm:p-4 x-modal-overlay"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        className="x-modal-panel relative w-full max-w-[600px] overflow-hidden rounded-none bg-white shadow-2xl dark:bg-black sm:rounded-2xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-center justify-between px-4 pb-1 pt-3 sm:px-5">
          <button
            type="button"
            onClick={onClose}
            aria-label="Close simulation modal"
            className="rounded-full p-2 text-black transition-colors hover:bg-neutral-100 dark:text-white dark:hover:bg-neutral-900"
          >
            <IconX size={20} />
          </button>
          <h3 className="text-base font-semibold">User Activity Simulation</h3>
          <span className="w-10" aria-hidden />
        </div>

        <div className="max-h-[calc(90vh-56px)] overflow-y-auto overflow-x-hidden px-4 pb-4 sm:px-5">
          {isLoading && (
            <p className="text-sm text-neutral-500">Loading settings...</p>
          )}
          {isError && (
            <p className="text-sm text-red-500">
              Failed to load simulation settings.
            </p>
          )}

        {!isLoading && !isError && localConfig && (
          <div className="min-w-0 space-y-4 overflow-x-hidden">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label className="text-sm">
                Min post age (hours)
                <input
                  type="number"
                  min={0}
                  max={1000}
                  value={localConfig.minPostAgeHours}
                  onChange={(e) =>
                    setLocalConfig({
                      ...localConfig,
                      minPostAgeHours: Number(e.target.value),
                    })
                  }
                  className="mt-1 block w-full max-w-full rounded-lg border border-neutral-300 bg-transparent px-2 py-1.5 text-sm dark:border-neutral-700"
                />
              </label>
              <label className="text-sm">
                Max post age (hours)
                <input
                  type="number"
                  min={0}
                  max={1000}
                  value={localConfig.maxPostAgeHours}
                  onChange={(e) =>
                    setLocalConfig({
                      ...localConfig,
                      maxPostAgeHours: Number(e.target.value),
                    })
                  }
                  className="mt-1 block w-full max-w-full rounded-lg border border-neutral-300 bg-transparent px-2 py-1.5 text-sm dark:border-neutral-700"
                />
              </label>
            </div>

            <div className="space-y-2 rounded-xl border border-neutral-200 p-3 dark:border-neutral-800">
              <p className="text-sm font-medium">Actions</p>
              <Toggle
                checked={localConfig.allowLike}
                onChange={(allowLike) => setLocalConfig({ ...localConfig, allowLike })}
                label="Put likes"
              />
              <Toggle
                checked={localConfig.allowComment}
                onChange={(allowComment) =>
                  setLocalConfig({ ...localConfig, allowComment })
                }
                label="Write comments"
              />
              <Toggle
                checked={localConfig.allowRepost}
                onChange={(allowRepost) =>
                  setLocalConfig({ ...localConfig, allowRepost })
                }
                label="Repost"
              />
              <Toggle
                checked={localConfig.allowFavorite}
                onChange={(allowFavorite) =>
                  setLocalConfig({ ...localConfig, allowFavorite })
                }
                label="Add to favorites"
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium">
                Participants max: {participantsValue}
              </label>
              <input
                type="range"
                min={0}
                max={Math.max(0, maxParticipantsAllowed)}
                value={participantsValue}
                onChange={(e) =>
                  setLocalConfig({
                    ...localConfig,
                    participantsMax: Number(e.target.value),
                  })
                }
                className="h-2 w-full cursor-pointer appearance-none rounded-full bg-neutral-200 accent-sky-500 dark:bg-neutral-700"
              />
              <p className="mt-1 text-xs text-neutral-500">
                Available users: {data?.usersCount ?? 0}, max allowed:{" "}
                {maxParticipantsAllowed}
              </p>
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium">Activity level</label>
              <div className="relative">
                <select
                  value={localConfig.activityLevel}
                  onChange={(e) =>
                    setLocalConfig({
                      ...localConfig,
                      activityLevel: e.target.value as ActivityLevel,
                    })
                  }
                  className="block w-full max-w-full appearance-none rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm dark:border-neutral-700 dark:bg-neutral-900"
                >
                  {ACTIVITY_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
                <IconChevronDown
                  size={16}
                  className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-neutral-500"
                />
              </div>
              <p className="mt-1 text-xs text-neutral-500">
                {
                  ACTIVITY_OPTIONS.find(
                    (option) => option.value === localConfig.activityLevel,
                  )?.hint
                }
              </p>
            </div>

            <div className="rounded-xl border border-neutral-200 p-3 text-xs text-neutral-600 dark:border-neutral-800 dark:text-neutral-300">
              <p>Total actions: {data?.stats.totalActions ?? 0}</p>
              <p>Likes: {data?.stats.totalLikes ?? 0}</p>
              <p>Comments: {data?.stats.totalComments ?? 0}</p>
              <p>Reposts: {data?.stats.totalReposts ?? 0}</p>
              <p>Favorites: {data?.stats.totalFavorites ?? 0}</p>
            </div>

            <div className="flex w-full flex-wrap items-center gap-2 overflow-hidden">
              <button
                type="button"
                onClick={() =>
                  saveMutation.mutate({
                    minPostAgeHours: localConfig.minPostAgeHours,
                    maxPostAgeHours: localConfig.maxPostAgeHours,
                    allowLike: localConfig.allowLike,
                    allowComment: localConfig.allowComment,
                    allowRepost: localConfig.allowRepost,
                    allowFavorite: localConfig.allowFavorite,
                    participantsMax: localConfig.participantsMax,
                    activityLevel: localConfig.activityLevel,
                  })
                }
                disabled={saveMutation.isPending}
                className="max-w-full rounded-full bg-black px-4 py-2 text-sm font-semibold text-white disabled:opacity-60 dark:bg-white dark:text-black"
              >
                {saveMutation.isPending ? "Saving..." : "Save settings"}
              </button>

              {(data?.running ?? false) ? (
                <button
                  type="button"
                  onClick={() => stopMutation.mutate()}
                  disabled={stopMutation.isPending}
                  className="max-w-full rounded-full border border-neutral-300 px-4 py-2 text-sm font-semibold disabled:opacity-60 dark:border-neutral-700"
                >
                  {stopMutation.isPending ? "Stopping..." : "Stop"}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => startMutation.mutate()}
                  disabled={startMutation.isPending}
                  className="max-w-full rounded-full border border-sky-500 px-4 py-2 text-sm font-semibold text-sky-600 disabled:opacity-60 dark:text-sky-400"
                >
                  {startMutation.isPending ? "Starting..." : "Start"}
                </button>
              )}
            </div>
          </div>
        )}
        </div>
      </div>
    </div>
  );
}
