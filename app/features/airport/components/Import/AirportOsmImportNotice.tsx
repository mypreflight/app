import { Button } from "flowbite-react";
import React from "react";
import { LuCloudDownload, LuCloudOff } from "react-icons/lu";
import { Link } from "react-router";
import type { ManagedAirport } from "~/features/airport/model/airport.model";
import { osmImportStateOf } from "~/features/airport/model/calculation/osmImport.calculation";
import { describeOsmUpdateFailure } from "~/features/airport/model/mapper/osmFailure.mapper";
import { OsmImportState } from "~/features/airport/model/osmImport.model";
import { NoticePanel } from "~/features/flight/components/Dashboard/Tracking/Progress/NoticePanel";
import { FormattedIcaoTime } from "~/shared/ui/Date/FormattedIcaoTime";

type Props = {
  airport: ManagedAirport;
  enrichPath: string;
};

export function AirportOsmImportNotice({ airport, enrichPath }: Props) {
  const failure = airport.osmUpdateFailure;

  switch (osmImportStateOf(airport)) {
    case OsmImportState.Importing:
      return (
        <NoticePanel
          tone="info"
          icon={LuCloudDownload}
          title="Importing from OpenStreetMap"
          description="The boundary, runways, terminals, stands and gates are read in the background and appear here once they land, and the ground detail follows. A read takes from seconds to a few minutes."
        />
      );
    case OsmImportState.Retrying:
      return (
        <NoticePanel
          tone="warning"
          icon={LuCloudOff}
          title="OpenStreetMap could not be reached"
          description={
            failure && (
              <>
                The last try failed, and the import tries again in the background. Last tried at{" "}
                <FormattedIcaoTime date={new Date(failure.failedAt)} />.
              </>
            )
          }
        />
      );
    case OsmImportState.Failed:
      return (
        <NoticePanel
          tone="warning"
          icon={LuCloudOff}
          title="OpenStreetMap import failed"
          description={failure && describeOsmUpdateFailure(failure, airport.icaoCode)}
          action={
            <Button as={Link} to={enrichPath} color="alternative" size="sm">
              Enrich data
            </Button>
          }
        />
      );
    case OsmImportState.Settled:
      return null;
  }
}
