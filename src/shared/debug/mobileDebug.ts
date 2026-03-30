type DebugLogger = (message: string) => void;

declare global {
  interface Window {
    __mobileDebugLog?: DebugLogger;
  }
}

let initialized = false;

function shouldEnablePanel() {
  if (!import.meta.env.DEV) return false;

  const hasDebugFlag = window.location.search.includes("mobileDebug=1");
  const isSmallScreen = window.matchMedia("(max-width: 900px)").matches;
  const isTouch =
    "ontouchstart" in window || navigator.maxTouchPoints > 0;

  return hasDebugFlag || (isSmallScreen && isTouch);
}

export function mobileDebugLog(message: string) {
  window.__mobileDebugLog?.(message);
}

export function installMobileDebugPanel() {
  if (initialized || !shouldEnablePanel()) return;
  initialized = true;

  const panel = document.createElement("pre");
  panel.style.cssText = [
    "position:fixed",
    "left:0",
    "right:0",
    "bottom:0",
    "max-height:45vh",
    "overflow:auto",
    "background:#0b0b0b",
    "color:#ff7d7d",
    "padding:10px 12px",
    "font:12px/1.4 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace",
    "z-index:999999",
    "white-space:pre-wrap",
    "margin:0",
    "border-top:1px solid #333",
  ].join(";");

  panel.textContent = "[mobile-debug] enabled";
  document.body.appendChild(panel);

  const appendLine = (line: string) => {
    const time = new Date().toLocaleTimeString();
    panel.textContent += `\n${time} ${line}`;
    panel.scrollTop = panel.scrollHeight;
  };

  window.__mobileDebugLog = appendLine;

  appendLine(`url=${window.location.href}`);
  appendLine(`ua=${navigator.userAgent}`);

  window.addEventListener("error", (event) => {
    appendLine(
      `ERROR ${event.message} @ ${event.filename}:${event.lineno}:${event.colno}`,
    );
  });

  window.addEventListener("unhandledrejection", (event) => {
    const reason =
      typeof event.reason === "string"
        ? event.reason
        : JSON.stringify(event.reason, null, 0);
    appendLine(`UNHANDLED_REJECTION ${reason}`);
  });

  const originalError = console.error;
  console.error = (...args: unknown[]) => {
    const text = args
      .map((arg) => {
        if (typeof arg === "string") return arg;
        try {
          return JSON.stringify(arg);
        } catch {
          return String(arg);
        }
      })
      .join(" | ");
    appendLine(`CONSOLE_ERROR ${text}`);
    originalError(...args);
  };
}

