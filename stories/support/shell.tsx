import type { Decorator } from "@storybook/react-vite";
import React from "react";
import { ShellSlot, ShellSlotsProvider, useShellSlotTarget } from "~/app-state/useShellSlots";
import { PinnedAirportsProvider } from "~/features/airport/hooks/usePinnedAirports";
import { AppBottomBar } from "~/shared/ui/Shell/AppBottomBar";

function MenuPanel() {
  return (
    <nav
      aria-label="Flight menu"
      ref={useShellSlotTarget(ShellSlot.MenuPanel)}
      className="flex w-48 shrink-0 flex-col gap-4 empty:hidden"
    />
  );
}

function BottomBar() {
  return <AppBottomBar contentRef={useShellSlotTarget(ShellSlot.BottomBar)} />;
}

export const withShellSlots: Decorator = (Story) => (
  <PinnedAirportsProvider>
    <ShellSlotsProvider>
      <div className="flex gap-4">
        <MenuPanel />
        <div className="min-w-0 flex-1">
          <Story />
          <BottomBar />
        </div>
      </div>
    </ShellSlotsProvider>
  </PinnedAirportsProvider>
);
