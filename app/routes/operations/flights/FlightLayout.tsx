import type { Route } from ".react-router/types/app/routes/operations/flights/+types/FlightLayout";
import React, { useEffect, useState } from "react";
import { Outlet, useLoaderData, useNavigate, useRevalidator } from "react-router";
import { useDataRefresh } from "~/app-state/useDataRefresh";
import { useToast } from "~/app-state/useToast";
import { type FlightServiceType, FlightSource, FlightStatus, type Tracking } from "~/features/flight";
import { FlightPlanRevisionReview } from "~/features/flight/components/Briefing/FlightPlanRevisionReview";
import { EmergencyInProgressAlert } from "~/features/flight/components/Header/EmergencyInProgressAlert";
import { FlightCancellationNotice } from "~/features/flight/components/Header/FlightCancellationNotice";
import { FlightHeader } from "~/features/flight/components/Header/FlightHeader";
import { FlightTabs } from "~/features/flight/components/Header/FlightTabs";
import { AssignCaptainModal } from "~/features/flight/components/Modal/AssignCaptainModal";
import { CancelFlightModal } from "~/features/flight/components/Modal/CancelFlightModal";
import { ReleaseFlightModal } from "~/features/flight/components/Modal/ReleaseFlightModal";
import { RemoveFlightModal } from "~/features/flight/components/Modal/RemoveFlightModal";
import { UpdateServiceTypeModal } from "~/features/flight/components/Modal/UpdateServiceTypeModal";
import { UpdateTrackingModal } from "~/features/flight/components/Modal/UpdateTrackingModal";
import { TrackedFlightProvider, useTrackedFlight } from "~/features/flight/hooks/useTrackedFlight";
import { FLIGHT_PLAN_REVIEWABLE_STATUSES } from "~/features/flight/model/flightPlanRevision.model";
import { describeCaptainRefusal } from "~/features/flight/model/mapper/captainRefusal.mapper";
import { flightListCrumb } from "~/features/flight/model/mapper/flightListCrumb.mapper";
import { describeLoadsheetRefusal } from "~/features/flight/model/mapper/loadsheetRefusal.mapper";
import { FlightService } from "~/features/flight/service";
import { useRotationPilot } from "~/features/rotation/hooks/useRotationPilot";
import { useApi } from "~/shared/api/useApi";
import { usePageTitle } from "~/shared/hooks/usePageTitle";
import { PageHeader } from "~/shared/ui/Shell/PageHeader";

const REVIEWABLE = new Set<FlightStatus>(FLIGHT_PLAN_REVIEWABLE_STATUSES);

export async function clientLoader({ params }: Route.ClientLoaderArgs) {
  const service = new FlightService();
  const [flight, loadsheets] = await Promise.all([service.fetchById(params.id), service.fetchLoadsheets(params.id)]);
  return { flight, loadsheets };
}

function FlightLayoutContent() {
  const { flight, loadsheets } = useLoaderData<typeof clientLoader>();
  const { flightService } = useApi();
  const { success, error } = useToast();
  const { markRefreshed } = useDataRefresh();
  const { activeEmergency, delayRequest, events, setFlightId, reload } = useTrackedFlight();
  const navigate = useNavigate();
  const revalidator = useRevalidator();

  const [releasePending, setReleasePending] = useState(false);
  const [captainPending, setCaptainPending] = useState(false);
  const [removePending, setRemovePending] = useState(false);
  const [cancelPending, setCancelPending] = useState(false);
  const [trackingPending, setTrackingPending] = useState(false);
  const [serviceTypePending, setServiceTypePending] = useState(false);

  const choosingCaptain = releasePending || captainPending;
  const rotationPilot = useRotationPilot(flight.operator.id, flight.id, choosingCaptain && flight.pilot === null);
  const defaultCaptainId = flight.pilot?.id ?? rotationPilot.pilotId;

  usePageTitle(`${flight.flightNumberWithoutSpaces} | Flight`);

  useEffect(() => {
    setFlightId(flight.id);
  }, [flight.id, setFlightId]);

  useEffect(() => {
    markRefreshed();
  }, [markRefreshed]);

  const handleRelease = async (flightId: string, captainId: string) => {
    try {
      await flightService.markAsReady(flightId, captainId);
      success(`Flight ${flight.flightNumberWithoutSpaces} released to its captain.`);
      setReleasePending(false);
      revalidator.revalidate();
    } catch (reason: unknown) {
      error(
        describeLoadsheetRefusal(reason, flight.aircraft.cabinLayout?.id ?? null) ??
          describeCaptainRefusal(reason) ??
          "Failed to release flight. Try again.",
      );
    }
  };

  const handleAssignCaptain = async (flightId: string, captainId: string) => {
    try {
      await flightService.assignCaptain(flightId, captainId);
      success(`Captain of flight ${flight.flightNumberWithoutSpaces} changed.`);
      setCaptainPending(false);
      revalidator.revalidate();
    } catch (reason: unknown) {
      error(describeCaptainRefusal(reason) ?? "Failed to change the captain. Try again.");
    }
  };

  const handleRemove = async (flightId: string) => {
    try {
      await flightService.remove(flightId);
      success(`Flight ${flight.flightNumberWithoutSpaces} removed.`);
      navigate("/flights");
    } catch {
      error("Failed to remove flight. Try again.");
    }
  };

  const handleUpdateTracking = async (flightId: string, tracking: Tracking) => {
    try {
      await flightService.updateTracking(flightId, tracking);
      success("Flight visibility updated.");
      setTrackingPending(false);
      revalidator.revalidate();
    } catch {
      error("Failed to update flight visibility. Try again.");
    }
  };

  const handleUpdateServiceType = async (flightId: string, serviceType: FlightServiceType) => {
    try {
      await flightService.updateServiceType(flightId, serviceType);
      success("Flight service type updated.");
      setServiceTypePending(false);
      revalidator.revalidate();
    } catch {
      error("Failed to update flight service type. Try again.");
    }
  };

  return (
    <>
      <PageHeader crumbs={[flightListCrumb(flight.status), { label: flight.flightNumber, mono: true }]} />
      {activeEmergency && (
        <div className="mb-3">
          <EmergencyInProgressAlert flightId={flight.id} />
        </div>
      )}
      <div className="mb-3">
        <FlightHeader
          flight={flight}
          hasPreliminaryLoadsheet={loadsheets.preliminary !== null}
          onRelease={() => setReleasePending(true)}
          onAssignCaptain={() => setCaptainPending(true)}
          onRemove={() => setRemovePending(true)}
          onCancel={() => setCancelPending(true)}
          onUpdateTracking={() => setTrackingPending(true)}
          onUpdateServiceType={() => setServiceTypePending(true)}
        />
      </div>
      {flight.source === FlightSource.SimBrief && REVIEWABLE.has(flight.status) && (
        <FlightPlanRevisionReview
          flightId={flight.id}
          flightNumber={flight.flightNumberWithoutSpaces}
          events={events}
          onBehalfOfCaptain={true}
          look="notice"
          onDecided={() => {
            revalidator.revalidate();
            void reload();
          }}
        />
      )}
      {flight.status === FlightStatus.Cancelled && (
        <div className="mb-3">
          <FlightCancellationNotice flightId={flight.id} />
        </div>
      )}
      <FlightTabs
        id={flight.id}
        showPlanTabs={flight.source === FlightSource.SimBrief}
        hasActiveEmergency={activeEmergency !== null}
        hasPendingDelays={delayRequest?.hasPendingReports ?? false}
      />
      <Outlet />

      {releasePending && !rotationPilot.loading && (
        <ReleaseFlightModal
          flight={flight}
          defaultCaptainId={defaultCaptainId}
          release={handleRelease}
          cancel={() => setReleasePending(false)}
        />
      )}
      {captainPending && !rotationPilot.loading && (
        <AssignCaptainModal
          flight={flight}
          defaultCaptainId={defaultCaptainId}
          assign={handleAssignCaptain}
          cancel={() => setCaptainPending(false)}
        />
      )}
      {cancelPending && (
        <CancelFlightModal close={() => setCancelPending(false)} onCancelled={() => revalidator.revalidate()} />
      )}
      {removePending && (
        <RemoveFlightModal flight={flight} remove={handleRemove} cancel={() => setRemovePending(false)} />
      )}
      {trackingPending && (
        <UpdateTrackingModal flight={flight} update={handleUpdateTracking} cancel={() => setTrackingPending(false)} />
      )}
      {serviceTypePending && (
        <UpdateServiceTypeModal
          flight={flight}
          update={handleUpdateServiceType}
          cancel={() => setServiceTypePending(false)}
        />
      )}
    </>
  );
}

export default function FlightLayout() {
  return (
    <TrackedFlightProvider>
      <FlightLayoutContent />
    </TrackedFlightProvider>
  );
}
