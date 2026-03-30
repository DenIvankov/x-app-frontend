function resolveApiOrigin() {
  const envUrl = String(import.meta.env.VITE_API_URL || "").trim();
  const host = window.location.hostname;
  const protocol = window.location.protocol || "http:";
  const fallback = `${protocol}//${host}:3000`;

  if (!envUrl) return fallback;

  const openedViaIp = host !== "localhost" && host !== "127.0.0.1";
  const pointsToLocalhost =
    envUrl.includes("localhost") || envUrl.includes("127.0.0.1");

  const normalizedBase =
    openedViaIp && pointsToLocalhost
      ? envUrl.replace("localhost", host).replace("127.0.0.1", host)
      : envUrl;

  try {
    return new URL(normalizedBase).origin;
  } catch {
    return fallback;
  }
}

export function resolveApiAssetUrl(value: unknown) {
  if (typeof value !== "string" || value.trim() === "") return undefined;

  const raw = value.trim();
  if (raw.startsWith("http://") || raw.startsWith("https://")) return raw;

  const origin = resolveApiOrigin();
  const path = raw.startsWith("/") ? raw : `/${raw}`;
  return `${origin}${path}`;
}
