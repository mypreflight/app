import React from "react";
import type { FlightListLinks } from "~/features/flight/components/List/FlightListLinks";
import { FlightBlockCell } from "~/features/flight/components/Table/Cell/FlightBlockCell";
import { FlightCaptainCell } from "~/features/flight/components/Table/Cell/FlightCaptainCell";
import { FlightCell } from "~/features/flight/components/Table/Cell/FlightCell";
import { FlightDateCell } from "~/features/flight/components/Table/Cell/FlightDateCell";
import { FlightEndCell } from "~/features/flight/components/Table/Cell/FlightEndCell";
import { FlightStateCell } from "~/features/flight/components/Table/Cell/FlightStateCell";
import type { Flight } from "~/features/flight/model/flight.model";

type Props = {
  flight: Flight;
  links: FlightListLinks;
  isUnderItsDay: boolean;
};

export function StackedFlight({ flight, links, isUnderItsDay }: Props) {
  return (
    <div className="grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
      <FlightCell flight={flight} links={links} />
      <FlightStateCell flight={flight} />
      <div className="col-span-2 grid grid-cols-[minmax(0,1fr)_3.5rem_minmax(0,1fr)] items-center gap-3">
        <FlightEndCell flight={flight} end="departure" links={links} />
        <FlightBlockCell flight={flight} />
        <FlightEndCell flight={flight} end="arrival" links={links} />
      </div>
      <FlightCaptainCell flight={flight} />
      <FlightDateCell flight={flight} isUnderItsDay={isUnderItsDay} />
    </div>
  );
}
