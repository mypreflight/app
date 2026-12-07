import { type Airframe, WeightCategory } from "~/features/airframe/model/airframe.model";
import { StandAircraft } from "~/features/parking-position/model/standAircraft.model";

const TYPE_FAMILIES: [RegExp, StandAircraft][] = [
  [/^(AT4|AT7|DH8|DHC6|DHC7|SF34|SB20|E110)/, StandAircraft.Turboprop],
  [/^(CRJ|E13|E14|E45|F70|F100)/, StandAircraft.RegionalRearEngine],
  [/^(E17|E19|E27|E29|E75)/, StandAircraft.RegionalWingEngine],
  [/^B75/, StandAircraft.SingleAisle],
  [/^B74/, StandAircraft.Boeing747],
  [/^A34/, StandAircraft.AirbusA340],
  [/^A38/, StandAircraft.AirbusA380],
];

const WIDE_BODY_CATEGORIES = new Set([WeightCategory.Heavy, WeightCategory.Super]);

export function standAircraft(airframe: Pick<Airframe, "type" | "weightCategory">): StandAircraft {
  const family = TYPE_FAMILIES.find(([pattern]) => pattern.test(airframe.type.toUpperCase()));

  if (family !== undefined) {
    return family[1];
  }

  return WIDE_BODY_CATEGORIES.has(airframe.weightCategory) ? StandAircraft.WideBody : StandAircraft.SingleAisle;
}
