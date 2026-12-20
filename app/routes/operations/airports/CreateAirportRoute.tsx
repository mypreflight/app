import React, { useState } from "react";
import { useNavigate } from "react-router";
import { CreateAirportModal } from "~/features/airport/components/Forms/CreateAirportModal";
import { ImportAirportModal } from "~/features/airport/components/Import/ImportAirportModal";
import { useAirportList } from "~/features/airport/components/List/airportListContext";
import { AIRPORT_MANAGEMENT_BASE } from "~/features/airport/components/Management/airportSections";
import type { ManagedAirport } from "~/features/airport/model/airport.model";

export default function CreateAirportRoute() {
  const { reload, listPath } = useAirportList();
  const navigate = useNavigate();
  const [enteringByHand, setEnteringByHand] = useState(false);

  const close = () => navigate(listPath);

  const handleCreated = () => {
    reload();
    navigate(listPath);
  };

  const handleImported = (airport: ManagedAirport) => {
    navigate(`${AIRPORT_MANAGEMENT_BASE}/${airport.id}`);
  };

  if (enteringByHand) {
    return <CreateAirportModal close={close} onCreated={handleCreated} />;
  }

  return <ImportAirportModal close={close} onImported={handleImported} onEnterByHand={() => setEnteringByHand(true)} />;
}
