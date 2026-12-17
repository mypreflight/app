import React from "react";
import type { Operator } from "~/features/operator";
import { operatorFinUrl } from "~/features/operator/components/OperatorFin";

export type ParkedAircraft = {
  registration: string;
  operator: Pick<Operator, "icaoCode" | "shortName">;
};

type Props = {
  aircraft: ParkedAircraft | null;
  standName: string | null;
};

export function ParkedAircraftPin({ aircraft, standName }: Props) {
  const fin = aircraft ? operatorFinUrl(aircraft.operator.icaoCode) : undefined;
  const title = aircraft?.registration ?? (standName === null ? null : `Stand ${standName}`);

  return (
    <>
      <span className="map-parked" />
      {title !== null && (
        <div className="map-aircraft-label map-aircraft-label--globe map-aircraft-label--parked">
          {fin && aircraft && (
            <img src={fin} alt={`${aircraft.operator.shortName} tail fin`} className="map-aircraft-label__fin" />
          )}
          <span className="map-aircraft-label__identity">
            <span className="map-aircraft-label__flight">{title}</span>
            {aircraft && standName !== null && (
              <span className="map-aircraft-label__registration">Stand {standName}</span>
            )}
          </span>
        </div>
      )}
    </>
  );
}
