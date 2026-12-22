import React, { type ReactNode } from "react";
import { useAuth } from "~/app-state/useAuth";
import { ShellSlot, useShellSlotTarget } from "~/app-state/useShellSlots";
import { useSidebar } from "~/app-state/useSidebar";
import { PinnedAirportsDrawer } from "~/features/airport/components/Drawer/PinnedAirportsDrawer";
import { UserRole } from "~/features/user";
import { useAppEnvironment } from "~/shared/hooks/useAppEnvironment";
import { AppBottomBar } from "~/shared/ui/Shell/AppBottomBar";
import { AppTopBar } from "~/shared/ui/Shell/AppTopBar";

type Props = {
  children: ReactNode;
};

export function AppShellBars({ children }: Props) {
  const { user } = useAuth();
  const { discordInvitationHash, appVersion } = useAppEnvironment();
  const { isPanelHidden, expand } = useSidebar();
  const topBarRef = useShellSlotTarget(ShellSlot.TopBar);
  const bottomBarRef = useShellSlotTarget(ShellSlot.BottomBar);
  const isPilot = user?.role === UserRole.CabinCrew;

  return (
    <div className="flex min-h-0 min-w-0 flex-1 flex-col md:me-2 md:pb-[max(0.5rem,env(safe-area-inset-bottom))]">
      {user !== null && (
        <AppTopBar
          account={{ name: user.name, email: user.email }}
          discordInviteUrl={discordInvitationHash ? `https://discord.gg/${discordInvitationHash}` : null}
          version={appVersion}
          contentRef={topBarRef}
          onShowMenu={isPanelHidden ? expand : undefined}
        />
      )}
      {children}
      {isPilot ? <PinnedAirportsDrawer actionsRef={bottomBarRef} /> : <AppBottomBar contentRef={bottomBarRef} />}
    </div>
  );
}
