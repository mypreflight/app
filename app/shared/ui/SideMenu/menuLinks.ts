import type { IconType } from "react-icons";
import {
  LuArmchair,
  LuBuilding2,
  LuChartColumn,
  LuClock,
  LuContainer,
  LuFileClock,
  LuFileDiff,
  LuHistory,
  LuImage,
  LuImages,
  LuMapPinned,
  LuPlane,
  LuPlaneTakeoff,
  LuRepeat,
  LuTowerControl,
} from "react-icons/lu";

export type MenuLink = {
  label: string;
  href: string;
  icon: IconType;
  badge?: number;
};

export type MenuGroup = {
  label: string;
  links: MenuLink[];
};

export const AIRPORTS_LIBRARY: MenuLink = {
  label: "Airports library",
  href: "/airports-library",
  icon: LuTowerControl,
};

export const LOGBOOK: MenuLink[] = [
  { label: "Flight history", href: "/flight-history", icon: LuFileClock },
  { label: "Rotations", href: "/rotations", icon: LuRepeat },
  { label: "Aircraft history", href: "/aircraft-history", icon: LuPlane },
  { label: "Travel log", href: "/travels", icon: LuMapPinned },
  { label: "Statistics", href: "/stats", icon: LuChartColumn },
];

export function postcardAlbum(waiting: number): MenuLink {
  return { label: "Album", href: "/my-postcards", icon: LuImages, badge: waiting };
}

export const FLIGHT_PLANS: MenuLink = { label: "Flight plans", href: "/flights", icon: LuFileClock };

export const CURRENT_FLIGHTS: MenuLink = { label: "Current flights", href: "/current-flights", icon: LuPlaneTakeoff };

export const FINISHED_FLIGHTS: MenuLink = { label: "Flight history", href: "/finished-flights", icon: LuHistory };

export function delayReviews(waiting: number): MenuLink {
  return { label: "Delay reviews", href: "/delays", icon: LuClock, badge: waiting };
}

export function dataChanges(waiting: number): MenuLink {
  return { label: "Data changes", href: "/data-changes", icon: LuFileDiff, badge: waiting };
}

export const CENSUS: MenuLink[] = [
  { label: "Airports", href: "/airports", icon: LuTowerControl },
  { label: "Operators", href: "/operators", icon: LuBuilding2 },
];

export const CATALOGUE: MenuLink[] = [
  { label: "Cabin layouts", href: "/cabin-layouts", icon: LuArmchair },
  { label: "Cargo holds", href: "/cargo-holds", icon: LuContainer },
  { label: "Postcards", href: "/postcards", icon: LuImage },
];

export function isWithin(pathname: string, href: string): boolean {
  return pathname === href || pathname.startsWith(`${href}/`);
}
