import { Button } from "flowbite-react";
import React, { useState } from "react";
import { FaFileImport, FaGear } from "react-icons/fa6";
import { HiPlus } from "react-icons/hi";
import { Link, useNavigate } from "react-router";
import { useAuth } from "~/app-state/useAuth";
import { useToast } from "~/app-state/useToast";
import { ImportSimbriefFlightModal } from "~/features/flight/components/Modal/ImportSimbriefFlightModal";
import { awaitsSeatAcceptance } from "~/features/flight/model/calculation/simbriefImportFailure.calculation";
import type { Flight } from "~/features/flight/model/flight.model";
import { describeSimbriefImportFailure } from "~/features/flight/model/mapper/simbriefImportFailure.mapper";
import { useApi } from "~/shared/api/useApi";

export function PlanFlightActions() {
  const { flightService } = useApi();
  const { user } = useAuth();
  const navigate = useNavigate();
  const { success, error } = useToast();
  const [importing, setImporting] = useState(false);
  const [decidingOnSeats, setDecidingOnSeats] = useState(false);

  const simbriefUserId = user?.simbriefUserId ?? null;
  const hasSimbriefId = Boolean(simbriefUserId);

  const openFlight = (flight: Flight) => {
    success(`Flight ${flight.flightNumber} imported from SimBrief`);
    navigate(`/flights/${flight.id}/overview`);
  };

  const handleImport = async () => {
    setImporting(true);
    try {
      openFlight(await flightService.importFlightFromSimbrief());
    } catch (err) {
      if (awaitsSeatAcceptance(err)) {
        setDecidingOnSeats(true);
        return;
      }

      console.error("Failed to import flight from SimBrief", err);
      error(describeSimbriefImportFailure(err));
    } finally {
      setImporting(false);
    }
  };

  return (
    <>
      {hasSimbriefId ? (
        <Button size="xs" color="light" className="space-x-1.5" onClick={handleImport} disabled={importing}>
          <FaFileImport aria-hidden={true} />
          <span>Import from SimBrief</span>
        </Button>
      ) : (
        <Button as={Link} to="/me/account" size="xs" color="light" className="space-x-1.5">
          <FaGear aria-hidden={true} />
          <span>Add your SimBrief ID</span>
        </Button>
      )}
      <Button as={Link} to="/flights/new" size="xs" color="indigo" className="space-x-1.5">
        <HiPlus aria-hidden={true} />
        <span>Create new</span>
      </Button>
      {decidingOnSeats && simbriefUserId !== null && (
        <ImportSimbriefFlightModal
          simbriefUserId={simbriefUserId}
          checksIn={false}
          imported={openFlight}
          close={() => setDecidingOnSeats(false)}
        />
      )}
    </>
  );
}
