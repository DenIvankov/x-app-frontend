export function formatRelativeTime(value?: string) {
  if (!value) return "";

  const date = parseDate(value);
  if (Number.isNaN(date.getTime())) return "";

  const diffMs = Date.now() - date.getTime();
  const diffSec = Math.max(0, Math.floor(diffMs / 1000));

  if (diffSec < 60) return `${diffSec}s`;
  if (diffSec < 60 * 60) return `${Math.floor(diffSec / 60)}m`;
  if (diffSec < 60 * 60 * 24) return `${Math.floor(diffSec / 3600)}h`;

  const diffDays = Math.floor(diffSec / (60 * 60 * 24));
  if (diffDays < 7) return `${diffDays}d`;

  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  });
}

function parseDate(value: string) {
  const normalized =
    value.includes(" ") && !value.includes("T") ? value.replace(" ", "T") : value;
  return new Date(normalized);
}
