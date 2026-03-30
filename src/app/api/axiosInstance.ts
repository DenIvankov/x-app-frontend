import axios from "axios";
import { authService } from "./authService";
// import { mobileDebugLog } from "@/shared/debug/mobileDebug";

function resolveApiUrl() {
  const envUrl = String(import.meta.env.VITE_API_URL || "").trim();
  const host = window.location.hostname;
  const protocol = window.location.protocol || "http:";
  const fallback = `${protocol}//${host}:3000`;

  if (!envUrl) return fallback;

  const openedViaIp = host !== "localhost" && host !== "127.0.0.1";
  const pointsToLocalhost =
    envUrl.includes("localhost") || envUrl.includes("127.0.0.1");

  if (openedViaIp && pointsToLocalhost) {
    return envUrl.replace("localhost", host).replace("127.0.0.1", host);
  }

  return envUrl;
}

const API_URL = resolveApiUrl();
// mobileDebugLog(`API_BASE_URL ${API_URL}`);

export const axiosInstance = axios.create({
  baseURL: API_URL,
  timeout: 10000,
});

// ==========================
// 🔐 REQUEST INTERCEPTOR
// ==========================
axiosInstance.interceptors.request.use((config) => {
  const token = authService.getToken();

  if (token) {
    config.headers = config.headers || {};
    config.headers.Authorization = `Bearer ${token}`;
  }
  // mobileDebugLog(
  //   `HTTP ${String(config.method || "GET").toUpperCase()} ${config.baseURL || ""}${config.url || ""}`,
  // );

  return config;
});

// ==========================
// 📥 RESPONSE INTERCEPTOR
// ==========================
axiosInstance.interceptors.response.use(
  (response) => response,
  (error) => {
    // if (axios.isAxiosError(error)) {
    //   const method = String(error.config?.method || "GET").toUpperCase();
    //   const target = `${error.config?.baseURL || ""}${error.config?.url || ""}`;
    //   const status = error.response?.status ?? "NO_STATUS";
    //   const message =
    //     typeof error.response?.data?.message === "string"
    //       ? error.response.data.message
    //       : Array.isArray(error.response?.data?.message)
    //         ? error.response?.data?.message.join(", ")
    //         : error.message;
    //
    //   mobileDebugLog(
    //     `HTTP_ERROR ${method} ${target} -> ${status} | ${message}`,
    //   );
    // } else {
    //   mobileDebugLog(`HTTP_ERROR non-axios ${String(error)}`);
    // }

    if (error.response?.status === 401) {
      authService.clearToken();
      window.location.href = "/login";
    }

    return Promise.reject(error);
  },
);
