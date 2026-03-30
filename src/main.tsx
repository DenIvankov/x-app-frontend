import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { MantineProvider } from "@mantine/core";
import { ModalsProvider } from "@mantine/modals";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import "@mantine/core/styles.css";
import { BrowserRouter } from "react-router";

import "./index.css";
import App from "./App.tsx";
import { ThemeProvider } from "./shared/theme/ThemeProvider";
// import { installMobileDebugPanel } from "./shared/debug/mobileDebug";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 0,
      gcTime: 0,
    },
  },
});
// installMobileDebugPanel();

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <MantineProvider>
          <ModalsProvider>
            <BrowserRouter>
              <App />
            </BrowserRouter>
          </ModalsProvider>
        </MantineProvider>
      </ThemeProvider>
    </QueryClientProvider>
  </StrictMode>,
);
