import type { ReactElement } from "react";
import { useAuth } from "~/app-state/useAuth";
import { CheckInButton } from "~/features/flight/components/Dashboard/Tracking/FlightProgressControl/Button/CheckInButton";
import { CloseFlightButton } from "~/features/flight/components/Dashboard/Tracking/FlightProgressControl/Button/CloseFlightButton";
import { FinishBoardingButton } from "~/features/flight/components/Dashboard/Tracking/FlightProgressControl/Button/FinishBoardingButton";
import { ReportButton } from "~/features/flight/components/Dashboard/Tracking/FlightProgressControl/Button/ReportButton";
import type {
  FlightProgressButtonProps,
  FlightProgressTone,
} from "~/features/flight/components/Dashboard/Tracking/FlightProgressControl/progressButton";
import { useTrackedFlight } from "~/features/flight/hooks/useTrackedFlight";
import { flightAutomation } from "~/features/flight/model/calculation/flightAutomation.calculation";
import { closureBlock } from "~/features/flight/model/calculation/flightClosure.calculation";
import { gsxHandling } from "~/features/flight/model/calculation/gsxHandling.calculation";
import { type Flight, FlightStatus } from "~/features/flight/model/flight.model";
import type { AutomationCondition, AutomationState } from "~/features/flight/model/flightAutomation.model";
import type { ClosureBlock } from "~/features/flight/model/flightClosure.model";
import { manualReportLabel } from "~/features/flight/model/mapper/flightAutomation.mapper";
import { mayCheckIn } from "~/features/flight/model/policy/captain.policy";
import { toHuman } from "~/i18n/translate";

type TrackedFlight = ReturnType<typeof useTrackedFlight>;

function handlingNoun(status: FlightStatus, flight: Flight): string {
  return toHuman.flight.status.short(status, flight.serviceType).toLowerCase();
}

function mapStatusToButton(
  flight: Flight,
  props: FlightProgressButtonProps,
  tracked: TrackedFlight,
): ReactElement | null {
  const onboarding = handlingNoun(FlightStatus.BoardingStarted, flight);
  const offboarding = handlingNoun(FlightStatus.OffboardingStarted, flight);

  switch (flight.status) {
    case FlightStatus.Ready:
      return <CheckInButton {...props} />;
    case FlightStatus.CheckedIn:
      return (
        <ReportButton
          {...props}
          report={tracked.startBoarding}
          failureMessage={`Could not start ${onboarding}. Try again.`}
        />
      );
    case FlightStatus.BoardingStarted:
      return <FinishBoardingButton {...props} />;
    case FlightStatus.BoardingFinished:
      return (
        <ReportButton
          {...props}
          report={tracked.reportOffBlock}
          failureMessage="Could not report off-block. Try again."
        />
      );
    case FlightStatus.TaxiingOut:
      return (
        <ReportButton {...props} report={tracked.reportTakeoff} failureMessage="Could not report takeoff. Try again." />
      );
    case FlightStatus.InCruise:
      return (
        <ReportButton {...props} report={tracked.reportArrival} failureMessage="Could not report arrival. Try again." />
      );
    case FlightStatus.TaxiingIn:
      return (
        <ReportButton
          {...props}
          report={tracked.reportOnBlock}
          failureMessage="Could not report on-block. Try again."
        />
      );
    case FlightStatus.OnBlock:
      return (
        <ReportButton
          {...props}
          report={tracked.startOffboarding}
          failureMessage={`Could not start ${offboarding}. Try again.`}
        />
      );
    case FlightStatus.OffboardingStarted:
      return (
        <ReportButton
          {...props}
          report={tracked.finishOffboarding}
          failureMessage={`Could not finish ${offboarding}. Try again.`}
        />
      );
    case FlightStatus.OffboardingFinished:
      return <CloseFlightButton {...props} />;
    default:
      return null;
  }
}

type NextStep = {
  heading: string;
  detail: string | null;
};

const AUTOMATIC_DETAILS: Record<string, string> = {
  "off-block": "Reported automatically once the aircraft starts moving.",
  takeoff: "Reported automatically once airborne.",
  arrival: "Reported automatically after landing at the destination.",
};

function nextStep(flight: Flight, automation: AutomationState | null): NextStep {
  if (automation?.isAutomatic === true) {
    return {
      heading: `Watching for ${automation.subject}`,
      detail: AUTOMATIC_DETAILS[automation.subject] ?? automation.description,
    };
  }

  const onboarding = handlingNoun(FlightStatus.BoardingStarted, flight);
  const offboarding = handlingNoun(FlightStatus.OffboardingStarted, flight);
  const manualDetail = automation?.description ?? null;

  switch (flight.status) {
    case FlightStatus.Ready:
      return { heading: "Ready to check in?", detail: "Check-in opens the schedule and your estimates." };
    case FlightStatus.CheckedIn:
      return {
        heading: `Ready to begin ${onboarding}?`,
        detail: `${toHuman.flight.status.short(FlightStatus.BoardingStarted, flight.serviceType)} runs until you file the final loadsheet.`,
      };
    case FlightStatus.BoardingStarted:
      return { heading: `Is ${onboarding} complete?`, detail: `Finishing ${onboarding} opens the final loadsheet.` };
    case FlightStatus.BoardingFinished:
      return { heading: "Ready for off-block?", detail: manualDetail };
    case FlightStatus.TaxiingOut:
      return { heading: "Airborne?", detail: manualDetail };
    case FlightStatus.InCruise:
      return { heading: "Landed?", detail: manualDetail };
    case FlightStatus.TaxiingIn:
      return { heading: "Parked on stand?", detail: "Report on-block once the aircraft is parked." };
    case FlightStatus.OnBlock:
      return { heading: `Ready to begin ${offboarding}?`, detail: null };
    case FlightStatus.OffboardingStarted:
      return { heading: `Is ${offboarding} complete?`, detail: null };
    case FlightStatus.OffboardingFinished:
      return { heading: "Ready to close the flight?", detail: "Closing the flight asks for the fuel burned." };
    default:
      return { heading: "Check-in not open yet", detail: "It opens once operations releases this flight." };
  }
}

// A ready flight a pilot opens who isn't its captain: only the captain Operations released it to can check in.
function releasedToAnother(flight: Flight): NextStep {
  if (flight.pilot === null) {
    return {
      heading: "Awaiting a captain",
      detail: "Operations haven’t given this flight a captain yet, so nobody can check in.",
    };
  }

  return {
    heading: `Released to ${flight.pilot.name}`,
    detail: "Only the captain Operations released this flight to can check in.",
  };
}

function progressTone(automation: AutomationState | null): FlightProgressTone {
  if (automation === null) {
    return "indigo";
  }

  return automation.isAutomatic ? "alternative" : "warning";
}

function manualOverrideNote(automation: AutomationState | null): string | undefined {
  if (automation === null || !automation.isAutomatic) {
    return undefined;
  }

  return `Automatic ${automation.subject} detection is active. Report manually only if it missed the ${automation.subject}.`;
}

/** Who reports the step for the pilot, so the button waits in a menu for the day it goes missing. */
export type AutomaticStep = {
  subject: string;
  watcher: "transponder" | "gsx";
};

export type FlightNextStep = NextStep & {
  flight: Flight;
  block: ClosureBlock | null;
  action: ReactElement | null;
  conditions: AutomationCondition[];
  automatic: AutomaticStep | null;
};

function automaticStep(
  flight: Flight,
  automation: AutomationState | null,
  isGsxRunning: boolean,
): AutomaticStep | null {
  if (isGsxRunning) {
    return { subject: handlingNoun(flight.status, flight), watcher: "gsx" };
  }

  return automation?.isAutomatic === true ? { subject: automation.subject, watcher: "transponder" } : null;
}

/** What moves the flight on from here, who reports it and the button that does it by hand. */
export function useNextStep(): FlightNextStep | null {
  const tracked = useTrackedFlight();
  const { user } = useAuth();
  const { flight, events } = tracked;

  if (!flight) {
    return null;
  }

  const automation = flightAutomation(flight, events);
  const gsx = gsxHandling(flight, tracked.gsxSettings);
  const awaitsAnotherCaptain =
    flight.status === FlightStatus.Ready && !mayCheckIn(flight.pilot?.id ?? null, user?.id ?? null);
  const step = awaitsAnotherCaptain ? releasedToAnother(flight) : (gsx ?? nextStep(flight, automation));
  const label = automation?.isAutomatic === true ? manualReportLabel(automation) : undefined;
  const action = awaitsAnotherCaptain
    ? null
    : mapStatusToButton(
        flight,
        gsx === null
          ? { tone: progressTone(automation), label, confirmNote: manualOverrideNote(automation) }
          : { tone: "alternative", label: gsx.manualLabel },
        tracked,
      );

  return {
    heading: step.heading,
    detail: step.detail,
    flight,
    block:
      flight.status === FlightStatus.OffboardingFinished
        ? closureBlock(tracked.activeEmergency, tracked.delayRequest)
        : null,
    action,
    conditions: automation?.conditions ?? [],
    automatic: action === null ? null : automaticStep(flight, automation, gsx !== null),
  };
}
