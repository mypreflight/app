import { EARTH_CIRCUMFERENCE_NM, MOON_ROUND_TRIP_NM, type MoonTrip } from "~/features/stats/model/moonTrip.model";

export function moonTrip(distanceNm: number): MoonTrip {
  const flown = Math.max(0, distanceNm);
  const trips = Math.floor(flown / MOON_ROUND_TRIP_NM);
  const into = flown - trips * MOON_ROUND_TRIP_NM;

  return {
    trips,
    share: into / MOON_ROUND_TRIP_NM,
    toGo: MOON_ROUND_TRIP_NM - into,
    aroundEarth: flown / EARTH_CIRCUMFERENCE_NM,
  };
}
