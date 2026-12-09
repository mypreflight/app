import { Badge } from "flowbite-react";
import React from "react";
import { translateStatus } from "~/features/flight/i18n";
import { type FlightServiceType, FlightStatus } from "~/features/flight/model/flight.model";

type BadgeColor = "success" | "info" | "indigo" | "gray" | "warning";

const statusColor: Record<FlightStatus, BadgeColor> = {
  [FlightStatus.Created]: "indigo",
  [FlightStatus.Ready]: "indigo",
  [FlightStatus.CheckedIn]: "indigo",
  [FlightStatus.BoardingStarted]: "indigo",
  [FlightStatus.BoardingFinished]: "indigo",
  [FlightStatus.TaxiingOut]: "info",
  [FlightStatus.InCruise]: "info",
  [FlightStatus.TaxiingIn]: "info",
  [FlightStatus.OnBlock]: "success",
  [FlightStatus.OffboardingStarted]: "success",
  [FlightStatus.OffboardingFinished]: "success",
  [FlightStatus.Closed]: "gray",
  [FlightStatus.Cancelled]: "warning",
};

type Props = {
  status: FlightStatus;
  serviceType?: FlightServiceType;
  size?: "xs" | "sm";
};

export function FlightStatusBadge({ status, serviceType, size = "xs" }: Props) {
  return (
    <Badge color={statusColor[status]} size={size}>
      {translateStatus(status, serviceType)}
    </Badge>
  );
}
