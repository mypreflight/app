import React from "react";
import type { IconType } from "react-icons";
import { Link } from "react-router";
import { BottomNavClouds } from "~/shared/ui/BottomNav/BottomNavClouds";

export type RaisedTabTone = "filled" | "outline";

type Props = {
  label: string;
  icon: IconType;
  to: string;
  isActive: boolean;
  tone: RaisedTabTone;
};

const LABEL = "text-xs font-medium leading-none";

const SHAPE =
  "bottom-nav-pill flex flex-col items-center justify-end gap-1.5 overflow-hidden rounded-2xl outline-none transition-colors duration-150 [-webkit-tap-highlight-color:transparent] focus-visible:ring-2 focus-visible:ring-indigo-500";

const OUTLINE =
  "border-[1.5px] border-indigo-600 bg-white text-indigo-700 hover:bg-indigo-50 aria-[current=page]:bg-indigo-50 dark:border-indigo-400 dark:bg-gray-900 dark:text-indigo-200 dark:hover:bg-indigo-950 dark:aria-[current=page]:bg-indigo-950";

export function BottomNavRaisedTab({ label, icon: Icon, to, isActive, tone }: Props) {
  if (tone === "outline") {
    return (
      <Link
        to={to}
        replace
        viewTransition
        aria-current={isActive ? "page" : undefined}
        className={`${SHAPE} ${OUTLINE}`}
      >
        <Icon size={21} strokeWidth={2.25} aria-hidden />
        <span className={LABEL}>{label}</span>
      </Link>
    );
  }

  return (
    <Link
      to={to}
      replace
      viewTransition
      aria-current={isActive ? "page" : undefined}
      className={`${SHAPE} text-white ${isActive ? "bg-indigo-700" : "bg-indigo-600 hover:bg-indigo-700"}`}
    >
      <BottomNavClouds />
      <span className="nav-plane-flight relative z-10 flex items-center justify-center">
        <Icon size={21} strokeWidth={2.25} aria-hidden />
      </span>
      <span className={`${LABEL} relative z-10`}>{label}</span>
    </Link>
  );
}
