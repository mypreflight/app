import { Button, Tooltip } from "flowbite-react";
import React, { useState } from "react";
import { FaPlaneCircleExclamation, FaTriangleExclamation } from "react-icons/fa6";
import { ActiveDiversionPanel } from "~/features/diversion/components/ActiveDiversionPanel";
import { ReportDiversionModal } from "~/features/diversion/components/ReportDiversionModal";
import { ActiveEmergencyPanel } from "~/features/emergency/components/ActiveEmergencyPanel";
import { DeclareEmergencyModal } from "~/features/emergency/components/DeclareEmergencyModal";
import { EmergencyEmptyState } from "~/features/emergency/components/EmergencyEmptyState";
import { ResolvedEmergenciesHistory } from "~/features/emergency/components/ResolvedEmergenciesHistory";
import { FlightAlternateAirportsCard } from "~/features/flight/components/Airports/FlightAlternateAirportsCard";
import { useTrackedFlight } from "~/features/flight/hooks/useTrackedFlight";
import { canReportDiversion } from "~/features/flight/model/policy/diversion.policy";
import { canDeclareEmergency } from "~/features/flight/model/policy/emergency.policy";
import { LoadFailedState } from "~/shared/ui/Display/LoadFailedState";
import { CardHeader } from "~/shared/ui/Layout/CardHeader";
import { Container } from "~/shared/ui/Layout/Container";

export function FlightEmergenciesDiversionsTab() {
  const { flight, emergencies, emergenciesLoadFailed, activeEmergency, diversion } = useTrackedFlight();
  const [declaring, setDeclaring] = useState(false);
  const [reportingDiversion, setReportingDiversion] = useState(false);

  if (!flight) return null;

  const canDeclare = canDeclareEmergency(flight.status, activeEmergency);
  const resolved = emergencies.filter((e) => !e.isActive);

  const declareButton = (
    <Button color="red" onClick={() => setDeclaring(true)} disabled={!canDeclare}>
      <FaTriangleExclamation className="me-1.5" />
      Declare emergency
    </Button>
  );

  const emergencyActions = activeEmergency ? null : canDeclare ? (
    declareButton
  ) : (
    <Tooltip content="Available only between off-block and on-block.">
      <span>{declareButton}</span>
    </Tooltip>
  );

  const canReport = canReportDiversion(flight.status, diversion);

  const reportDiversionButton = (
    <Button color="red" onClick={() => setReportingDiversion(true)} disabled={!canReport}>
      <FaPlaneCircleExclamation className="me-1.5" />
      Report diversion
    </Button>
  );

  const diversionActions = diversion ? null : canReport ? (
    reportDiversionButton
  ) : (
    <Tooltip content="Available only between off-block and on-block.">
      <span>{reportDiversionButton}</span>
    </Tooltip>
  );

  return (
    <>
      <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-3">
        <FlightAlternateAirportsCard airports={flight.airports} />

        <div className="flex flex-col gap-4 lg:col-span-2">
          <Container padding="condensed" header={<CardHeader title="Emergencies" />}>
            {emergenciesLoadFailed ? (
              <LoadFailedState title="Emergency status could not be retrieved." />
            ) : activeEmergency ? (
              <ActiveEmergencyPanel emergency={activeEmergency} />
            ) : (
              <EmergencyEmptyState>
                No active emergency on this flight.
                {canDeclare
                  ? " Use the Declare button if a new situation arises."
                  : " Emergencies can be declared once the flight is off-block and before on-block."}
              </EmergencyEmptyState>
            )}

            {resolved.length > 0 && (
              <div className="flex flex-col gap-2">
                <h4 className="text-xs font-bold uppercase tracking-widest text-gray-500 dark:text-gray-400">
                  Past declarations
                </h4>
                <ResolvedEmergenciesHistory emergencies={resolved} />
              </div>
            )}

            {emergencyActions && <div className="flex justify-end">{emergencyActions}</div>}
          </Container>

          <Container padding="condensed" header={<CardHeader title="Diversions" />}>
            {diversion ? (
              <ActiveDiversionPanel diversion={diversion} />
            ) : (
              <EmergencyEmptyState>
                No diversion reported on this flight.
                {canReport
                  ? " Use the Report button if a diversion decision was made."
                  : " Diversions can be reported once the flight is off-block and before landing."}
              </EmergencyEmptyState>
            )}

            {diversionActions && <div className="flex justify-end">{diversionActions}</div>}
          </Container>
        </div>
      </div>

      {declaring && <DeclareEmergencyModal close={() => setDeclaring(false)} />}
      {reportingDiversion && <ReportDiversionModal close={() => setReportingDiversion(false)} />}
    </>
  );
}
