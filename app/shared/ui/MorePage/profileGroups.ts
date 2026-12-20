import { LuUser } from "react-icons/lu";
import { UserRole } from "~/features/user/model/user.model";
import {
  AIRPORTS_LIBRARY,
  CATALOGUE,
  CENSUS,
  dataChanges,
  FINISHED_FLIGHTS,
  LOGBOOK,
  type MenuGroup,
  postcardAlbum,
} from "~/shared/ui/SideMenu/menuLinks";

type WaitingCounts = {
  postcards: number;
  dataChanges: number;
};

const SETTINGS: MenuGroup = {
  label: "Settings",
  links: [{ label: "Account", href: "/me/account", icon: LuUser }],
};

function pilotGroups(postcardsWaiting: number): MenuGroup[] {
  return [
    { label: "Airports", links: [AIRPORTS_LIBRARY] },
    { label: "Logbook", links: LOGBOOK },
    { label: "Postcards", links: [postcardAlbum(postcardsWaiting)] },
  ];
}

function operationsGroups(dataChangesWaiting: number): MenuGroup[] {
  return [
    { label: "Flights", links: [FINISHED_FLIGHTS] },
    { label: "Reviews", links: [dataChanges(dataChangesWaiting)] },
    { label: "Census", links: CENSUS },
    { label: "Catalogue", links: CATALOGUE },
  ];
}

function groupsForRole(role: UserRole, waiting: WaitingCounts): MenuGroup[] {
  switch (role) {
    case UserRole.Operations:
      return operationsGroups(waiting.dataChanges);
    case UserRole.CabinCrew:
      return pilotGroups(waiting.postcards);
    case UserRole.Admin:
      return [];
  }
}

export function profileGroups(role: UserRole, waiting: WaitingCounts): MenuGroup[] {
  return [SETTINGS, ...groupsForRole(role, waiting)];
}
