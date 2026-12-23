import { debriefFlight } from "~/features/debrief/model/calculation/debrief.calculation";
import type { LandingDebrief, ProfileRecording, TakeoffDebrief } from "~/features/debrief/model/debrief.model";
import { parseProfileRecording } from "~/features/debrief/model/mapper/profileRecording.mapper";
import type { ApiProfileChunk } from "~/features/debrief/request";
import { type Flight, FlightStatus } from "~/features/flight";
import { type GroundDetail, NO_GROUND_DETAIL } from "~/features/ground-detail/model/groundDetail.model";
import type { Runway } from "~/features/runway";
import type { ServiceStubs } from "../support/api";
import { natFlight } from "./briefing";
import profile from "./frankfurt-new-york-profile.json";
import newYorkGround from "./new-york-ground.json";
import { CAPTAIN } from "./tracking";

const HALF_FLIGHT_MS = 4 * 60 * 60 * 1000;

const departureRunways = profile.departureRunways as unknown as Runway[];
const landingRunways = profile.landingRunways as unknown as Runway[];

export const wholeRecording: ProfileRecording = parseProfileRecording(profile.chunks as unknown as ApiProfileChunk[]);

export const emptyRecording: ProfileRecording = { moments: [], touchdowns: [] };

export const takeoffRecording: ProfileRecording = {
  moments: wholeRecording.moments.filter(({ at }) => at < wholeRecording.moments[0].at + HALF_FLIGHT_MS),
  touchdowns: [],
};

export function atSimulationRate(simulationRate: number): ProfileRecording {
  return { ...wholeRecording, moments: wholeRecording.moments.map((moment) => ({ ...moment, simulationRate })) };
}

const debrief = debriefFlight(
  wholeRecording,
  departureRunways,
  landingRunways,
  NO_GROUND_DETAIL,
  newYorkGround as unknown as GroundDetail,
);

export const takeoffDebrief = debrief.takeoff as TakeoffDebrief;
export const landingDebrief = debrief.landing as LandingDebrief;

export function debriefedFlight(status = FlightStatus.Closed): Flight {
  const flight = natFlight(status);
  flight.pilot = CAPTAIN;

  return flight;
}

export function debriefApi(recording: ProfileRecording, hasRunways = true): ServiceStubs {
  const { departureAirport } = natFlight();

  return {
    debriefService: { fetchRecording: async () => recording },
    runwayService: {
      fetchAll: async (airportId: string) => {
        if (!hasRunways) {
          return [];
        }

        return airportId === departureAirport.id ? departureRunways : landingRunways;
      },
    },
  };
}
