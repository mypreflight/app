import { prepareAirportMap } from "~/features/airport-map/infra/prepareAirportMap";
import type { AirportMap, AirportRecords } from "~/features/airport-map/model/airportMap.model";
import { hasTaxiways } from "~/features/airport-map/model/mapper/airportMap.mapper";
import { PublicGroundDetailService } from "~/features/ground-detail/service";

export async function loadAirportMap(
  airportId: string,
  records: Promise<AirportRecords>,
  needsTaxiways = true,
): Promise<AirportMap | null> {
  const [ground, loaded] = await Promise.all([new PublicGroundDetailService().fetchMap(airportId), records]);
  return !needsTaxiways || hasTaxiways(ground) ? prepareAirportMap(ground, loaded) : null;
}
