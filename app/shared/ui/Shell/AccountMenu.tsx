import { Dropdown, DropdownDivider, DropdownHeader, DropdownItem } from "flowbite-react";
import React from "react";
import { FaDiscord } from "react-icons/fa6";
import { LuArrowUpRight, LuFileText, LuLogOut, LuSettings } from "react-icons/lu";
import { Link } from "react-router";
import { getInitials } from "~/shared/lib/getInitials";
import { CHANGELOG_URL } from "~/shared/pwa/UpdateNotice";
import { FieldLabel } from "~/shared/ui/Display/FieldLabel";
import { ThemeModeSwitch } from "~/shared/ui/Shell/ThemeModeSwitch";

type Props = {
  name: string;
  email: string;
  discordInviteUrl: string | null;
  version: string;
};

const MAX_INITIALS = 2;

const AVATAR =
  "flex shrink-0 items-center justify-center rounded-full bg-indigo-100 font-bold tracking-wide text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-200";

const SIGN_OUT =
  "text-red-600 hover:bg-red-50 hover:text-red-700 focus:bg-red-50 focus:text-red-700 dark:text-red-400 dark:hover:bg-red-950/40 dark:hover:text-red-300 dark:focus:bg-red-950/40 dark:focus:text-red-300";

export function AccountMenu({ name, email, discordInviteUrl, version }: Props) {
  const initials = getInitials(name).slice(0, MAX_INITIALS);

  return (
    <Dropdown
      label={name}
      arrowIcon={false}
      placement="bottom-end"
      renderTrigger={() => (
        <button
          type="button"
          aria-label={`Account menu, ${name}`}
          className={`${AVATAR} size-8 cursor-pointer text-xs transition-[scale,box-shadow] duration-150 ease-out hover:ring-3 hover:ring-indigo-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 active:scale-[0.96] aria-expanded:ring-3 aria-expanded:ring-indigo-200 pointer-coarse:size-11 motion-reduce:transition-none dark:hover:ring-gray-800 dark:focus-visible:ring-offset-gray-900 dark:aria-expanded:ring-gray-700`}
        >
          {initials}
        </button>
      )}
    >
      <DropdownHeader>
        <span className={`${AVATAR} size-9 text-sm`} aria-hidden={true}>
          {initials}
        </span>
        <span className="min-w-0">
          <span className="block truncate text-sm font-semibold text-gray-900 dark:text-white">{name}</span>
          <span className="block truncate text-xs text-gray-500 dark:text-gray-400">{email}</span>
        </span>
      </DropdownHeader>
      <DropdownDivider />
      <DropdownItem as={Link} to="/me/account" icon={LuSettings}>
        Settings
      </DropdownItem>
      {discordInviteUrl !== null && (
        <DropdownItem as="a" href={discordInviteUrl} target="_blank" rel="noopener noreferrer" icon={FaDiscord}>
          <span className="flex-1 text-start">Discord community</span>
          <LuArrowUpRight size={14} aria-hidden={true} />
        </DropdownItem>
      )}
      <DropdownDivider />
      <li role="none" className="flex flex-col gap-2 px-3 pt-1.5 pb-2">
        <FieldLabel>Theme</FieldLabel>
        <ThemeModeSwitch />
      </li>
      <DropdownDivider />
      <DropdownItem as="a" href={CHANGELOG_URL} target="_blank" rel="noopener noreferrer" icon={LuFileText}>
        <span className="flex-1 text-start">What’s new</span>
        <span className="font-mono text-xs tabular-nums">{version}</span>
      </DropdownItem>
      <DropdownItem as={Link} to="/sign-out" viewTransition icon={LuLogOut} className={SIGN_OUT}>
        Sign out
      </DropdownItem>
    </Dropdown>
  );
}
