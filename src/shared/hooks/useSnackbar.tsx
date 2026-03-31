import { useCallback, useMemo, useState } from "react";

export function useSnackbar() {
  const [message, setMessage] = useState<string | null>(null);

  const showMessage = useCallback((text: string) => {
    setMessage(text);
    window.setTimeout(() => {
      setMessage(null);
    }, 3000);
  }, []);

  const showError = useCallback(
    (text: string) => {
      showMessage(text);
    },
    [showMessage],
  );

  const snackbarNode = useMemo(() => {
    if (!message) return null;
    return (
      <div className="fixed bottom-20 left-1/2 z-[120] -translate-x-1/2 rounded-xl bg-black px-4 py-2 text-sm font-medium text-white shadow-xl dark:bg-neutral-100 dark:text-black">
        {message}
      </div>
    );
  }, [message]);

  return { showMessage, showError, snackbarNode };
}
