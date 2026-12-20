import React from "react";
import { flushSync } from "react-dom";
import { LuPanelLeftClose, LuPanelLeftOpen } from "react-icons/lu";

export const SIDE_MENU_PANEL_ID = "side-menu-panel";
const HIDE_BUTTON_ID = "side-menu-hide";
const SHOW_BUTTON_ID = "side-menu-show";

type Props = {
  shown: boolean;
  onClick: () => void;
};

export function SideMenuPanelButton({ shown, onClick }: Props) {
  const label = shown ? "Hide the menu" : "Show the menu";
  const Icon = shown ? LuPanelLeftClose : LuPanelLeftOpen;

  const handleClick = () => {
    flushSync(onClick);
    document.getElementById(shown ? SHOW_BUTTON_ID : HIDE_BUTTON_ID)?.focus({ preventScroll: true });
  };

  return (
    <button
      type="button"
      id={shown ? HIDE_BUTTON_ID : SHOW_BUTTON_ID}
      onClick={handleClick}
      aria-label={label}
      aria-controls={SIDE_MENU_PANEL_ID}
      aria-expanded={shown}
      title={label}
      className="flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-lg text-gray-500 transition-colors duration-150 hover:bg-indigo-50 hover:text-indigo-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 dark:text-gray-400 dark:hover:bg-gray-800 dark:hover:text-white"
    >
      <Icon size={18} aria-hidden={true} />
    </button>
  );
}
