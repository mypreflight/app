import type { LatLngTuple } from "leaflet";
import type { AirportRecords } from "~/features/airport-map/model/airportMap.model";
import type { Taxiway } from "~/features/airport-map/model/taxiway.model";
import { type FoundGround, GroundKind } from "~/features/flight/model/groundSearch.model";
import type { Gate } from "~/features/gate/model/gate.model";
import type { ParkingPosition } from "~/features/parking-position/model/parkingPosition.model";

const MOST_OF_A_KIND = 4;

function plain(name: string): string {
  return name.toUpperCase().replace(/[\s-]/g, "");
}

function placed(
  { id, name, coordinates }: Pick<ParkingPosition | Gate, "id" | "name" | "coordinates">,
  kind: GroundKind,
  note: string | null,
): FoundGround[] {
  return coordinates === null
    ? []
    : [{ key: id, kind, name, note, place: [coordinates.latitude, coordinates.longitude], lines: [] }];
}

function namedTaxiways(taxiways: Taxiway[]): FoundGround[] {
  const linesByName = new Map<string, LatLngTuple[][]>();
  for (const { ref, path } of taxiways) {
    if (ref !== null) linesByName.set(ref, [...(linesByName.get(ref) ?? []), path]);
  }

  return [...linesByName].map(([name, lines]) => ({
    key: `taxiway-${name}`,
    kind: GroundKind.Taxiway,
    name,
    note: null,
    place: null,
    lines,
  }));
}

/** Every stand, gate and taxiway of an airport that has a place on the map. */
export function groundOf({ parkingPositions, gates, terminals }: AirportRecords, taxiways: Taxiway[]): FoundGround[] {
  const terminalNames = new Map(terminals.map(({ id, fullName }) => [id, fullName]));
  const terminalOf = (id: string | null) => (id === null ? null : (terminalNames.get(id) ?? null));

  return [
    ...parkingPositions.flatMap((stand) => placed(stand, GroundKind.Stand, terminalOf(stand.terminalId))),
    ...gates.flatMap((gate) => placed(gate, GroundKind.Gate, terminalOf(gate.terminalId))),
    ...namedTaxiways(taxiways),
  ];
}

/** What answers to the text, the exact name first and a few of each kind. */
export function findGround(ground: FoundGround[], query: string): FoundGround[] {
  const wanted = plain(query);
  if (wanted === "") {
    return [];
  }

  const matches = ground
    .filter(({ name }) => plain(name).startsWith(wanted))
    .sort(
      (a, b) =>
        Number(plain(b.name) === wanted) - Number(plain(a.name) === wanted) ||
        a.name.localeCompare(b.name, "en", { numeric: true }),
    );

  return Object.values(GroundKind).flatMap((kind) =>
    matches.filter((match) => match.kind === kind).slice(0, MOST_OF_A_KIND),
  );
}
