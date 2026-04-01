export function getApiErrorMessage(error: unknown, fallback: string) {
  const payload = (error as { response?: { data?: { message?: unknown } } })
    ?.response?.data?.message;

  if (typeof payload === "string") {
    return payload;
  }

  if (Array.isArray(payload)) {
    const messages = payload
      .filter((entry): entry is string => typeof entry === "string")
      .map((entry) => entry.trim())
      .filter(Boolean);

    if (messages.length > 0) {
      return messages.join(", ");
    }
  }

  return fallback;
}
