import { FlightCancellationReason, FlightCanceller } from "~/features/flight/model/cancellation.model";
import {
  AirportOnFlightType,
  FlightEventType,
  FlightServiceType,
  FlightStatus,
  GroundServiceSource,
  PassengerStatus,
  SpecialServiceRequest,
} from "~/features/flight/model/flight.model";
import { FlightFlag } from "~/features/flight/model/flightListQuery.model";
import {
  TurnaroundService,
  type TurnaroundServiceChange,
  TurnaroundServiceState,
} from "~/features/flight/model/turnaroundService.model";

type HandlingWording = {
  onboarding: string;
  offboarding: string;
  onboardingFinished: string;
  offboardingFinished: string;
};

function handlingWording(serviceType: FlightServiceType): HandlingWording {
  return serviceType === FlightServiceType.Cargo
    ? {
        onboarding: "Loading",
        offboarding: "Unloading",
        onboardingFinished: "Loading cargo finished",
        offboardingFinished: "Unloading cargo finished",
      }
    : {
        onboarding: "Boarding",
        offboarding: "Offboarding",
        onboardingFinished: "Boarding finished",
        offboardingFinished: "Offboarding finished",
      };
}

export function translateAirportOnFlightType(type: AirportOnFlightType): string {
  const labels: Record<AirportOnFlightType, string> = {
    [AirportOnFlightType.Departure]: "Departure",
    [AirportOnFlightType.Destination]: "Destination",
    [AirportOnFlightType.DestinationAlternate]: "Destination alternate",
    [AirportOnFlightType.EnrouteAlternate]: "Enroute alternate",
    [AirportOnFlightType.EtopsEntry]: "ETOPS entry",
    [AirportOnFlightType.EtopsExit]: "ETOPS exit",
  };

  return labels[type];
}

export function translateAirportOnFlightTypeShort(type: AirportOnFlightType): string {
  const labels: Record<AirportOnFlightType, string> = {
    [AirportOnFlightType.Departure]: "DEP",
    [AirportOnFlightType.Destination]: "ARR",
    [AirportOnFlightType.DestinationAlternate]: "ALTN",
    [AirportOnFlightType.EnrouteAlternate]: "ALTN",
    [AirportOnFlightType.EtopsEntry]: "ETOPS",
    [AirportOnFlightType.EtopsExit]: "ETOPS",
  };

  return labels[type];
}

export function translateGroundServiceSource(source: GroundServiceSource, eventType: FlightEventType): string {
  if (
    eventType === FlightEventType.DepartureParkingPositionWasChanged ||
    eventType === FlightEventType.ArrivalParkingPositionWasChanged
  ) {
    return source === GroundServiceSource.Gsx ? "Taken from GSX" : "Set manually";
  }

  const step = eventType === FlightEventType.OffboardingWasFinished ? "Finished" : "Started";
  const sources: Record<GroundServiceSource, string> = {
    [GroundServiceSource.Manual]: `${step} manually`,
    [GroundServiceSource.Override]: `${step} manually instead of GSX`,
    [GroundServiceSource.Gsx]: `${step} by GSX`,
  };

  return sources[source];
}

export function translateEventType(
  eventType: FlightEventType,
  serviceType: FlightServiceType = FlightServiceType.Passenger,
): string {
  const { onboarding, offboarding, onboardingFinished, offboardingFinished } = handlingWording(serviceType);
  const eventNames: Record<FlightEventType, string> = {
    [FlightEventType.FlightWasCreated]: "Flight plan registered",
    [FlightEventType.PreliminaryLoadsheetWasUpdated]: "Preliminary loadsheet updated",
    [FlightEventType.PassengerManifestWasRegenerated]: "New passenger manifest version",
    [FlightEventType.ScheduledTimesheetWasUpdated]: "Scheduled timesheet updated",
    [FlightEventType.PredictedTimesheetWasUpdated]: "Predicted timesheet updated",
    [FlightEventType.EstimatedTimesheetWasUpdated]: "Estimated times updated",
    [FlightEventType.DepartureParkingPositionWasChanged]: "Departure parking stand changed",
    [FlightEventType.DepartureRunwayWasChanged]: "Departure runway changed",
    [FlightEventType.ArrivalParkingPositionWasChanged]: "Arrival parking stand changed",
    [FlightEventType.ArrivalRunwayWasChanged]: "Arrival runway changed",
    [FlightEventType.AtcCallsignWasChanged]: "ATC callsign changed",
    [FlightEventType.FlightWasReleased]: "Flight released",
    [FlightEventType.CaptainWasAssigned]: "Captain assigned",
    [FlightEventType.PilotCheckedIn]: "Crew checked in",
    [FlightEventType.BoardingWasStarted]: `${onboarding} started`,
    [FlightEventType.BoardingWasFinished]: onboardingFinished,
    [FlightEventType.LivePositionReceived]: "Live position received",
    [FlightEventType.OffBlockWasReported]: "Off-block reported",
    [FlightEventType.TakeoffWasReported]: "Takeoff reported",
    [FlightEventType.ArrivalWasReported]: "Arrival reported",
    [FlightEventType.OnBlockWasReported]: "On-block reported",
    [FlightEventType.OffboardingWasStarted]: `${offboarding} started`,
    [FlightEventType.OffboardingWasFinished]: offboardingFinished,
    [FlightEventType.FlightWasClosed]: "Flight closed",
    [FlightEventType.FlightWasCancelled]: "Flight cancelled",
    [FlightEventType.ReplacementFlightWasScheduled]: "Put back on the schedule",
    [FlightEventType.FlightTrackWasSaved]: "Flight track saved",
    [FlightEventType.EmergencyWasDeclared]: "Emergency declared",
    [FlightEventType.EmergencyWasUpdated]: "Emergency updated",
    [FlightEventType.EmergencyWasResolved]: "Emergency resolved",
    [FlightEventType.DiversionWasReported]: "Diversion reported",
    [FlightEventType.DiversionWasUpdated]: "Diversion updated",
    [FlightEventType.DelayRequestWasCreated]: "Delay request created",
    [FlightEventType.DelayReportWasFiled]: "Delay report filed",
    [FlightEventType.DelayReportWasAccepted]: "Delay report accepted",
    [FlightEventType.DelayReportWasRejected]: "Delay report rejected",
    [FlightEventType.TurnaroundServiceWasChanged]: "Ground service changed",
    [FlightEventType.FlightPlanRevisionWasFound]: "Flight plan revision issued",
    [FlightEventType.FlightPlanRevisionWasAccepted]: "Flight plan revision accepted",
    [FlightEventType.FlightPlanRevisionWasRejected]: "Flight plan revision rejected",
  };

  return eventNames[eventType] ?? eventType;
}

export function translateTurnaroundService(service: TurnaroundService): string {
  const services: Record<TurnaroundService, string> = {
    [TurnaroundService.Refueling]: "Refuelling",
    [TurnaroundService.Catering]: "Catering",
    [TurnaroundService.Jetway]: "Jetway",
    [TurnaroundService.Stairs]: "Stairs",
    [TurnaroundService.Gpu]: "Ground power",
    [TurnaroundService.Deicing]: "De-icing",
    [TurnaroundService.Water]: "Water service",
    [TurnaroundService.Lavatory]: "Toilet service",
    [TurnaroundService.Cleaning]: "Cleaning",
    [TurnaroundService.Pushback]: "Pushback",
  };

  return services[service];
}

export function translateTurnaroundServiceChange(change: TurnaroundServiceChange): string {
  const states: Record<TurnaroundServiceState, string> = {
    [TurnaroundServiceState.Requested]: "requested",
    [TurnaroundServiceState.Performing]: "started",
    [TurnaroundServiceState.Completed]: "finished",
    [TurnaroundServiceState.Bypassed]: "skipped",
  };

  return `${translateTurnaroundService(change.service)} ${states[change.state]}`;
}

export function translateStatus(
  status: FlightStatus,
  serviceType: FlightServiceType = FlightServiceType.Passenger,
): string {
  const { onboarding, offboarding, onboardingFinished, offboardingFinished } = handlingWording(serviceType);
  const statuses = {
    [FlightStatus.Created]: "Created",
    [FlightStatus.Ready]: "Ready",
    [FlightStatus.CheckedIn]: "Crew checked in",
    [FlightStatus.BoardingStarted]: `${onboarding} in progress`,
    [FlightStatus.BoardingFinished]: onboardingFinished,
    [FlightStatus.TaxiingOut]: "Taxiing out",
    [FlightStatus.InCruise]: "In cruise",
    [FlightStatus.TaxiingIn]: "Taxiing in",
    [FlightStatus.OnBlock]: "On block",
    [FlightStatus.OffboardingStarted]: `${offboarding} in progress`,
    [FlightStatus.OffboardingFinished]: offboardingFinished,
    [FlightStatus.Closed]: "Closed",
    [FlightStatus.Cancelled]: "Cancelled",
  };

  return statuses[status];
}

export function translateFlightFlag(flag: FlightFlag): string {
  const flags: Record<FlightFlag, string> = {
    [FlightFlag.Emergency]: "Emergency",
    [FlightFlag.Diverted]: "Diverted",
    [FlightFlag.Delayed]: "Delayed",
  };

  return flags[flag];
}

export function translatePhase(
  status: FlightStatus,
  serviceType: FlightServiceType = FlightServiceType.Passenger,
): string {
  const phases: Partial<Record<FlightStatus, string>> = {
    [FlightStatus.Created]: "Awaiting release",
    [FlightStatus.Ready]: "Ready for check-in",
  };

  return phases[status] ?? translateStatus(status, serviceType);
}

export function translateShortStatus(
  status: FlightStatus,
  serviceType: FlightServiceType = FlightServiceType.Passenger,
): string {
  const { onboarding, offboarding } = handlingWording(serviceType);
  const statuses = {
    [FlightStatus.Created]: "Created",
    [FlightStatus.Ready]: "Ready",
    [FlightStatus.CheckedIn]: "Checked in",
    [FlightStatus.BoardingStarted]: onboarding,
    [FlightStatus.BoardingFinished]: "Taxiing out",
    [FlightStatus.TaxiingOut]: "Taxiing out",
    [FlightStatus.InCruise]: "In cruise",
    [FlightStatus.TaxiingIn]: "Taxiing in",
    [FlightStatus.OnBlock]: "Just arrived",
    [FlightStatus.OffboardingStarted]: offboarding,
    [FlightStatus.OffboardingFinished]: offboarding,
    [FlightStatus.Closed]: "Closed",
    [FlightStatus.Cancelled]: "Cancelled",
  };

  return statuses[status];
}

export function translateStatusNextAction(
  status: FlightStatus,
  serviceType: FlightServiceType = FlightServiceType.Passenger,
): string | null {
  const { onboarding, offboarding } = handlingWording(serviceType);

  switch (status) {
    case FlightStatus.Ready:
      return "Check in for flight";
    case FlightStatus.CheckedIn:
      return `Start ${onboarding.toLowerCase()}`;
    case FlightStatus.BoardingStarted:
      return `Fill loadsheet and finish ${onboarding.toLowerCase()}`;
    case FlightStatus.BoardingFinished:
      return "Report off-block";
    case FlightStatus.TaxiingOut:
      return "Report takeoff";
    case FlightStatus.InCruise:
      return "Report arrival";
    case FlightStatus.TaxiingIn:
      return "Report on-block";
    case FlightStatus.OnBlock:
      return `Start ${offboarding.toLowerCase()}`;
    case FlightStatus.OffboardingStarted:
      return `Finish ${offboarding.toLowerCase()}`;
    case FlightStatus.OffboardingFinished:
      return "Close flight";
    default:
      return null;
  }
}

export function translatePassengerStatus(status: PassengerStatus): string {
  const labels: Record<PassengerStatus, string> = {
    [PassengerStatus.Boarded]: "Boarded",
    [PassengerStatus.NoShow]: "No-show",
  };

  return labels[status];
}

export function translateSpecialServiceRequest(request: SpecialServiceRequest): string {
  const labels: Record<SpecialServiceRequest, string> = {
    [SpecialServiceRequest.Infant]: "Infant in arms",
    [SpecialServiceRequest.WheelchairToRamp]: "Wheelchair to ramp",
    [SpecialServiceRequest.WheelchairToSteps]: "Wheelchair to steps",
    [SpecialServiceRequest.WheelchairToSeat]: "Wheelchair to seat",
    [SpecialServiceRequest.WheelchairDryBattery]: "Wheelchair, dry battery",
    [SpecialServiceRequest.WheelchairWetBattery]: "Wheelchair, wet battery",
    [SpecialServiceRequest.WheelchairLithiumBattery]: "Wheelchair, lithium battery",
    [SpecialServiceRequest.Stretcher]: "Stretcher",
    [SpecialServiceRequest.MedicalCase]: "Medical case",
    [SpecialServiceRequest.UnaccompaniedMinor]: "Unaccompanied minor",
    [SpecialServiceRequest.Blind]: "Blind or low vision",
    [SpecialServiceRequest.Deaf]: "Deaf or hard of hearing",
    [SpecialServiceRequest.MeetAndAssist]: "Meet and assist",
    [SpecialServiceRequest.PetInCabin]: "Pet in cabin",
    [SpecialServiceRequest.DeporteeEscorted]: "Deportee, escorted",
    [SpecialServiceRequest.DeporteeUnescorted]: "Deportee, unescorted",
    [SpecialServiceRequest.Inadmissible]: "Inadmissible passenger",
  };

  return labels[request];
}

export function translateCancellationReason(reason: FlightCancellationReason): string {
  const reasons: Record<FlightCancellationReason, string> = {
    [FlightCancellationReason.SimulatorCrashed]: "Simulator crashed or froze",
    [FlightCancellationReason.WrongPlanImported]: "Wrong plan imported",
    [FlightCancellationReason.PlanNeedsChanges]: "Plan needs changes",
    [FlightCancellationReason.ChangeOfPlans]: "Change of plans",
    [FlightCancellationReason.Weather]: "Weather",
    [FlightCancellationReason.AircraftProblem]: "Aircraft problem",
    [FlightCancellationReason.MyPreflightProblem]: "Problem with MyPreflight or the Transponder",
    [FlightCancellationReason.TryingOut]: "Just trying MyPreflight out",
    [FlightCancellationReason.Other]: "Other",
    [FlightCancellationReason.NotBoardedWithin24Hours]: "Not boarded within 24 hours",
    [FlightCancellationReason.LeftUnfinished]: "Left unfinished",
  };

  return reasons[reason];
}

export function translateCanceller(canceller: FlightCanceller): string {
  const cancellers: Record<FlightCanceller, string> = {
    [FlightCanceller.Pilot]: "the pilot",
    [FlightCanceller.Operations]: "Operations",
    [FlightCanceller.System]: "MyPreflight",
  };

  return cancellers[canceller];
}
