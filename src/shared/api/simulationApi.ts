import { axiosInstance } from "@/app/api/axiosInstance";

export type ActivityLevel = "low" | "medium" | "high" | "very_high";

export type SimulationConfig = {
  enabled: boolean;
  minPostAgeHours: number;
  maxPostAgeHours: number;
  allowLike: boolean;
  allowComment: boolean;
  allowRepost: boolean;
  allowFavorite: boolean;
  participantsMax: number;
  activityLevel: ActivityLevel;
};

export type SimulationStats = {
  totalActions: number;
  totalLikes: number;
  totalComments: number;
  totalReposts: number;
  totalFavorites: number;
  lastTickAt: string | null;
  lastActionAt: string | null;
};

export type SimulationStatus = {
  running: boolean;
  config: SimulationConfig;
  usersCount: number;
  maxParticipantsAllowed: number;
  intervalMs: number;
  stats: SimulationStats;
};

export const SIMULATION_STATUS_QUERY_KEY = ["simulation", "status"] as const;

export async function getSimulationStatus() {
  const response = await axiosInstance.get<SimulationStatus>("/simulation/status");
  return response.data;
}

export async function updateSimulationConfig(payload: Partial<SimulationConfig>) {
  const response = await axiosInstance.patch<SimulationStatus>(
    "/simulation/config",
    payload,
  );
  return response.data;
}

export async function startSimulation() {
  const response = await axiosInstance.post<SimulationStatus>("/simulation/start");
  return response.data;
}

export async function stopSimulation() {
  const response = await axiosInstance.post<SimulationStatus>("/simulation/stop");
  return response.data;
}
