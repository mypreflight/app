import React, { type ReactNode, type Ref } from "react";
import { AccountMenu } from "~/shared/ui/Shell/AccountMenu";
import { SideMenuPanelButton } from "~/shared/ui/SideMenu/SideMenuPanelButton";

type Props = {
  account: { name: string; email: string };
  discordInviteUrl: string | null;
  version: string;
  contentRef?: Ref<HTMLDivElement>;
  onShowMenu?: () => void;
  children?: ReactNode;
};

export function AppTopBar({ account, discordInviteUrl, version, contentRef, onShowMenu, children }: Props) {
  return (
    <header className="relative z-20 hidden min-h-13 items-center gap-5 py-2 md:flex">
      {onShowMenu && <SideMenuPanelButton shown={false} onClick={onShowMenu} />}
      <div ref={contentRef} className="flex min-w-0 flex-1 items-center gap-5">
        {children}
      </div>
      <AccountMenu name={account.name} email={account.email} discordInviteUrl={discordInviteUrl} version={version} />
    </header>
  );
}
