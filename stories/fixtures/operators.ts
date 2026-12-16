import { Continent } from "~/features/airport/model/airport.model";
import { Alliance, type Operator, OperatorServiceType, OperatorType } from "~/features/operator/model/operator.model";

export const lufthansa: Operator = {
  id: "40b1b34e-aea1-4cec-acbe-f2bf97c06d7d",
  icaoCode: "DLH",
  iataCode: "LH",
  shortName: "Lufthansa",
  fullName: "Deutsche Lufthansa AG",
  callsign: "LUFTHANSA",
  hubs: ["FRA", "MUC"],
  fleetSize: 9,
  fleetTypes: ["A339", "A359"],
  avgFleetAge: 14.2,
  logoUrl: "https://api-ninjas-data.s3.us-west-2.amazonaws.com/airline_logos/brandmark/lufthansa.png",
  backgroundUrl: null,
  type: OperatorType.Legacy,
  serviceType: OperatorServiceType.Both,
  continent: Continent.Europe,
  alliance: Alliance.StarAlliance,
};
