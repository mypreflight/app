import type { AtisClosure } from "~/features/airport/model/closure.model";
import type { CityRef } from "~/features/city/model/city.model";
import type { CountryRef } from "~/features/country/model/country.model";
import type { Coordinates } from "~/shared/models/coordinates";

export enum Continent {
  Africa = "africa",
  Antarctica = "antarctica",
  Asia = "asia",
  Europe = "europe",
  NorthAmerica = "north_america",
  Oceania = "oceania",
  SouthAmerica = "south_america",
}

export enum DataQuality {
  Low = "low",
  High = "high",
  Flagship = "flagship",
}

/** What kind of airport it is, by how much it matters to traffic and not by how complete its data is. */
export enum AerodromeType {
  InternationalHub = "international_hub",
  Commercial = "commercial",
  Local = "local",
  Business = "business",
}

export type AnnualPassengers = {
  count: number;
  year: number;
  source: string;
};

export type Airport = {
  id: string;
  icaoCode: string;
  iataCode: string;
  city: CityRef;
  name: string;
  country: CountryRef;
  timezone: string;
  continent: Continent;
  dataQuality: DataQuality;
  location: {
    longitude: number;
    latitude: number;
  };
  shape: Coordinates[] | null;
};

/** What the light list of every airport holds: enough to find, name and place one, but not its outline. */
export type AirportMarker = Pick<
  Airport,
  "id" | "icaoCode" | "iataCode" | "name" | "city" | "country" | "timezone" | "location"
> &
  Partial<Pick<ManagedAirport, "aerodromeType" | "annualPassengers">>;

export enum WeatherSource {
  AviationWeatherGov = "aviation_weather_gov",
  SayIntentions = "say_intentions",
  Vatsim = "vatsim",
  FaaDatis = "faa_datis",
  AtisGuru = "atis_guru",
}

export const DEFAULT_WEATHER_SOURCE = WeatherSource.AviationWeatherGov;

export enum AtisSource {
  SayIntentions = "say_intentions",
  Real = "real",
}

export const DEFAULT_ATIS_SOURCE = AtisSource.SayIntentions;

export enum WeatherInformationType {
  Atis = "atis",
  AtisArrival = "atis_arrival",
  AtisDeparture = "atis_departure",
  Metar = "metar",
  Taf = "taf",
}

export type AirportWeatherReport = {
  id: string;
  source: WeatherSource;
  informationType: WeatherInformationType;
  content: string;
  lastFetched: string;
  publishedAt: string | null;
  arrivalRunways: string[];
  departureRunways: string[];
  closures: AtisClosure[];
  hasUnreadClosures: boolean;
};

export enum OsmResource {
  Airport = "airport",
  Runway = "runway",
  Terminal = "terminal",
  ParkingPosition = "parkingPosition",
  Gate = "gate",
  GroundDetail = "groundDetail",
}

export enum OsmChangeStatus {
  Added = "added",
  Updated = "updated",
  Removed = "removed",
  NotChanged = "not-changed",
}

export enum OsmPushOutcome {
  Added = "added",
  Updated = "updated",
  Removed = "removed",
  Skipped = "skipped",
  Failed = "failed",
}

export type OsmFieldChange = {
  field: string;
  current: unknown;
  proposed: unknown;
};

export type OsmProposedChange = {
  key: string;
  resource: OsmResource;
  label: string;
  status: OsmChangeStatus;
  fields: OsmFieldChange[];
  requires: string[];
};

export type OsmProposalSummary = {
  added: number;
  removed: number;
  updated: number;
  notChanged: number;
};

export type AirportOsmProposal = {
  airportId: string;
  icaoCode: string;
  source: string;
  providerName: string | null;
  pulledAt: string;
  fromCache: boolean;
  isGroundDetailRead: boolean;
  groundDetailFailure: OsmPullFailureReason | null;
  summary: OsmProposalSummary;
  changes: OsmProposedChange[];
};

export enum OsmPullStatus {
  Idle = "idle",
  Pulling = "pulling",
  Failed = "failed",
}

export enum OsmPullFailureReason {
  AerodromeNotFound = "aerodrome_not_found",
  TooLarge = "too_large",
  Unavailable = "unavailable",
}

export type AirportOsmPullFailure = {
  reason: OsmPullFailureReason;
  message: string;
};

export type AirportOsmUpdateFailure = {
  reason: OsmPullFailureReason;
  failedAt: string;
};

/** The type and the passengers come with an airport's own read and the lists, never with a flight's airports. */
export type ManagedAirport = Airport & {
  aerodromeType: AerodromeType | null;
  annualPassengers: AnnualPassengers | null;
  awaitsOsmUpdate: boolean;
  osmUpdateFailure: AirportOsmUpdateFailure | null;
  lastDataUpdate: string | null;
};

/** An airport as the Operations list holds it, without its outline. */
export type ListedAirport = Omit<ManagedAirport, "shape">;

export type OsmPullProgress = {
  airportId: string;
  status: OsmPullStatus;
  elapsedSeconds: number | null;
  attempt: number | null;
  failure: AirportOsmPullFailure | null;
};

export type AirportOsmPullState = OsmPullProgress & {
  held: boolean;
};

/** A background read of OpenStreetMap as the dialog follows it, timed by this browser's clock. */
export type OsmPullRun = {
  startedAt: number;
  attempt: number;
};

export type OsmPushTotals = {
  added: number;
  removed: number;
  updated: number;
  skipped: number;
  failed: number;
};

export type OsmPushedChange = {
  key: string;
  outcome: OsmPushOutcome;
  reason?: string | null;
};

export type AirportOsmPushResult = {
  airportId: string;
  icaoCode: string;
  totals: OsmPushTotals;
  changes: OsmPushedChange[];
};
