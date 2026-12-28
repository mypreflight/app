import type { AirportMapLayer } from "~/features/airport/components/Overview/AirportLocationMap";
import type { Airport } from "~/features/airport/model/airport.model";
import type { Crumb } from "~/shared/ui/Section/Breadcrumbs";

export type AirportSectionKey =
  | "history"
  | "info"
  | "weather"
  | "atis"
  | "runways"
  | "terminals"
  | "parkingPositions"
  | "gates"
  | "groundDetail"
  | "notams";

export type AirportSection = {
  key: AirportSectionKey;
  path: string;
  title: string;
  addLabel?: string;
  filterPlaceholder: string;
  layers: AirportMapLayer[];
  mapTitle?: string;
  isFullWidth?: boolean;
  hasOwnToolbar?: boolean;
};

const historySection: AirportSection = {
  key: "history",
  path: "history",
  title: "History",
  filterPlaceholder: "",
  layers: [],
  isFullWidth: true,
};

/** Where an airport opens, though the history is listed before it. */
export const landingSection: AirportSection = {
  key: "runways",
  path: "runways",
  title: "Runways",
  addLabel: "Add runway",
  filterPlaceholder: "Filter by designator",
  layers: ["shape", "runways"],
};

export const airportSections: AirportSection[] = [
  historySection,
  landingSection,
  {
    key: "terminals",
    path: "terminals",
    title: "Terminals",
    addLabel: "Add terminal",
    filterPlaceholder: "Filter by name",
    layers: ["shape", "terminals"],
  },
  {
    key: "parkingPositions",
    path: "parking-positions",
    title: "Parking stands",
    addLabel: "Add parking stand",
    filterPlaceholder: "Filter by name or terminal",
    layers: ["shape", "parkingPositions"],
    isFullWidth: true,
    hasOwnToolbar: true,
  },
  {
    key: "gates",
    path: "gates",
    title: "Gates",
    addLabel: "Add gate",
    filterPlaceholder: "Filter by name or terminal",
    layers: ["shape", "gates"],
  },
  {
    key: "groundDetail",
    path: "ground-detail",
    title: "Ground detail",
    filterPlaceholder: "Filter by name",
    layers: ["shape", "runways", "terminals"],
    isFullWidth: true,
  },
  {
    key: "notams",
    path: "notams",
    title: "NOTAMs",
    filterPlaceholder: "Filter by number, subject or text",
    layers: ["shape", "runways", "terminals"],
    mapTitle: "Airport layout",
  },
];

const infoSection: AirportSection = { key: "info", path: "info", title: "Info", filterPlaceholder: "", layers: [] };

/** Where an airport opens in the library, though its info is listed before it. */
export const libraryLandingSection: AirportSection = {
  key: "weather",
  path: "weather",
  title: "Weather",
  filterPlaceholder: "",
  layers: [],
};

const atisSection: AirportSection = { key: "atis", path: "atis", title: "ATIS", filterPlaceholder: "", layers: [] };

const LIBRARY_ORDER: AirportSectionKey[] = ["notams", "runways", "terminals", "parkingPositions", "gates"];

export const librarySections: AirportSection[] = [
  infoSection,
  libraryLandingSection,
  atisSection,
  ...LIBRARY_ORDER.flatMap((key) => airportSections.filter((section) => section.key === key)).map((section) =>
    section.key === "parkingPositions" ? { ...section, title: "Stands" } : section,
  ),
];

export function resolveActiveSection(pathname: string, sections: AirportSection[] = airportSections): AirportSection {
  const segments = pathname.split("/").filter(Boolean);
  return (
    sections.find((section) => segments.includes(section.path)) ??
    (sections === librarySections ? libraryLandingSection : landingSection)
  );
}

export const AIRPORT_MANAGEMENT_BASE = "/airports";
export const AIRPORT_LIBRARY_BASE = "/airports-library";

export function sectionPath(basePath: string, airportId: string, section: AirportSection): string {
  return `${basePath}/${airportId}/${section.path}`;
}

export type CrumbRoot = {
  path: string;
  label: string;
};

export function airportCrumbs(
  base: CrumbRoot,
  airport: Pick<Airport, "id" | "icaoCode">,
  section: AirportSection,
): Crumb[] {
  return [
    { label: base.label, to: base.path },
    { label: airport.icaoCode, mono: true, to: `${base.path}/${airport.id}` },
    { label: section.title },
  ];
}

export function sectionCreatePath(airportId: string, section: AirportSection): string {
  return `${sectionPath(AIRPORT_MANAGEMENT_BASE, airportId, section)}/new`;
}

export function sectionMapTitle(section: AirportSection): string {
  return section.mapTitle ?? `Airport area and ${section.title.toLowerCase()}`;
}

const AIRPORT_EDIT_PARAM = "edit";
const AIRPORT_EDIT_VALUE = "airport";
const AIRPORT_ENRICH_PARAM = "enrich";
const AIRPORT_ENRICH_VALUE = "openstreetmap";

export function airportEditPath(pathname: string): string {
  return `${pathname}?${AIRPORT_EDIT_PARAM}=${AIRPORT_EDIT_VALUE}`;
}

export function isAirportEditRequested(searchParams: URLSearchParams): boolean {
  return searchParams.get(AIRPORT_EDIT_PARAM) === AIRPORT_EDIT_VALUE;
}

export function airportEnrichPath(pathname: string): string {
  return `${pathname}?${AIRPORT_ENRICH_PARAM}=${AIRPORT_ENRICH_VALUE}`;
}

export function isAirportEnrichRequested(searchParams: URLSearchParams): boolean {
  return searchParams.get(AIRPORT_ENRICH_PARAM) === AIRPORT_ENRICH_VALUE;
}
