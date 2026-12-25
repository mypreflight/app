import type { Decorator } from "@storybook/react-vite";
import React from "react";
import { DataRefreshProvider } from "~/app-state/useDataRefresh";

export const withDataRefresh: Decorator = (Story) => (
  <DataRefreshProvider>
    <Story />
  </DataRefreshProvider>
);
