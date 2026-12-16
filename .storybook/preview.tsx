import "../app/styles/index.css";
import type { Preview } from "@storybook/react-vite";
import { ThemeProvider, useThemeMode } from "flowbite-react";
import React, { createContext, type ReactNode, useContext, useEffect, useState } from "react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { configure } from "storybook/test";
import { ToastProvider } from "~/app-state/useToast";
import type { FlightPathElement } from "~/features/flight";
import { ApiProvider } from "~/shared/api/useApi";
import { installModalEntrance } from "~/shared/lib/modalEntrance";
import theme from "~/styles/theme";
import { serveAdsbTrack } from "../stories/support/adsb";
import { withoutViewTransitions } from "../stories/support/viewTransitions";

configure({ defaultIgnore: "script, style, .modal-ghost *", asyncUtilTimeout: 3000 });

type ThemeName = "light" | "dark";

const StoryContent = createContext<ReactNode>(null);

function StoryOutlet() {
  return useContext(StoryContent);
}

type StoryRouterProps = {
  children: ReactNode;
};

function StoryRouter({ children }: StoryRouterProps) {
  const [router] = useState(() => createMemoryRouter([{ path: "*", Component: StoryOutlet }]));

  useEffect(() => () => router.dispose(), [router]);

  return (
    <StoryContent.Provider value={children}>
      <RouterProvider router={router} />
    </StoryContent.Provider>
  );
}

type ThemeModeProps = {
  mode: ThemeName;
  children: ReactNode;
};

function ThemeMode({ mode, children }: ThemeModeProps) {
  const { setMode } = useThemeMode();

  useEffect(() => {
    setMode(mode);
  }, [mode, setMode]);

  return children;
}

const preview: Preview = {
  tags: ["autodocs"],
  globalTypes: {
    theme: {
      description: "Colour theme",
      toolbar: {
        title: "Theme",
        icon: "mirror",
        items: [
          { value: "light", title: "Light" },
          { value: "dark", title: "Dark" },
        ],
        dynamicTitle: true,
      },
    },
  },
  initialGlobals: {
    theme: "light",
  },
  parameters: {
    layout: "padded",
    controls: { expanded: true, sort: "requiredFirst" },
    docs: { toc: true },
  },
  beforeAll: () => installModalEntrance(),
  beforeEach: ({ parameters }) => {
    const restoreFetch = serveAdsbTrack((parameters.adsbTrack as FlightPathElement[] | undefined) ?? []);
    const restoreViewTransitions = withoutViewTransitions();

    return () => {
      restoreViewTransitions();
      restoreFetch();
    };
  },
  decorators: [
    (Story, { globals }) => (
      <StoryRouter>
        <ToastProvider>
          <ApiProvider>
            <ThemeProvider theme={theme()} props={{ modal: { initialFocus: -1, dismissible: true } }}>
              <ThemeMode mode={globals.theme as ThemeName}>
                <div className="rounded-2xl bg-gray-100 p-4 font-sans text-gray-700 dark:bg-gray-950 dark:text-gray-200">
                  <Story />
                </div>
              </ThemeMode>
            </ThemeProvider>
          </ApiProvider>
        </ToastProvider>
      </StoryRouter>
    ),
  ],
};

export default preview;
