import type { LatLngTuple } from "leaflet";
import type { Airport } from "~/features/airport/model/airport.model";
import { nauticalMilesToMetres } from "~/features/route/model/calculation/routeFigures.calculation";
import type { EtopsRing, EtopsRingSpec, RingAirport } from "~/features/route/model/etopsRings.model";
import type { EtopsPlan } from "~/features/route/model/route.model";
import { distanceInNauticalMiles, EARTH_RADIUS_METRES, geodesicCircle } from "~/shared/lib/greatCircle";

/** A runway may start this far from the point its airport stands for. */
const SAME_AIRPORT_NM = 5;

function ringSpec(kind: EtopsRingSpec["kind"], minutes: number | null, radiusNm: number): EtopsRingSpec {
  return minutes === null
    ? { kind, radiusNm, value: Math.round(radiusNm), unit: "nm" }
    : { kind, radiusNm, value: minutes, unit: "min" };
}

export function etopsRingSpecs(plan: EtopsPlan | null): EtopsRingSpec[] {
  if (plan === null) return [];

  const specs: EtopsRingSpec[] = [];

  if (plan.ruleRadiusNm !== null) {
    specs.push(ringSpec("rule", plan.ruleMinutes, plan.ruleRadiusNm));
  }
  if (plan.thresholdRadiusNm !== null) {
    specs.push(ringSpec("threshold", plan.thresholdMinutes, plan.thresholdRadiusNm));
  }

  return specs;
}

function angularRadius(radiusNm: number): number {
  return nauticalMilesToMetres(radiusNm) / EARTH_RADIUS_METRES;
}

export function etopsRings(plan: EtopsPlan | null, airports: Map<string, Airport>): EtopsRing[] {
  const specs = etopsRingSpecs(plan);
  const centres = (plan?.airports ?? [])
    .map((entry) => airports.get(entry.airportId))
    .filter((airport): airport is Airport => airport !== undefined);

  return centres.flatMap((airport) => {
    const centre: LatLngTuple = [airport.location.latitude, airport.location.longitude];

    return specs.map((spec) => ({
      key: `${airport.id}-${spec.kind}`,
      kind: spec.kind,
      path: geodesicCircle(centre, angularRadius(spec.radiusNm)),
      airport: airport.icaoCode,
      centre,
      value: spec.value,
      unit: spec.unit,
    }));
  });
}

function distance(a: LatLngTuple, b: LatLngTuple): number {
  return distanceInNauticalMiles({ latitude: a[0], longitude: a[1] }, { latitude: b[0], longitude: b[1] });
}

/** Every airport with a ring, once, without the route's own ends: their marks are on the map already. */
export function ringAirports(rings: EtopsRing[], route: LatLngTuple[]): RingAirport[] {
  const ends = route.length === 0 ? [] : [route[0], route[route.length - 1]];
  const airports = new Map(
    rings
      .filter(({ centre }) => ends.every((end) => distance(centre, end) > SAME_AIRPORT_NM))
      .map(({ airport, centre }): [string, RingAirport] => [airport, { icaoCode: airport, position: centre }]),
  );

  return [...airports.values()];
}
