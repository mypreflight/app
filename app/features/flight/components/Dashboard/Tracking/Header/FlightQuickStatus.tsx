import { Button } from "flowbite-react";
import React from "react";
import { FaRotateRight } from "react-icons/fa6";
import { twMerge } from "tailwind-merge";
import { useAdsbData } from "~/features/adsb/hooks/useAdsbData";
import { useTrackedFlight } from "~/features/flight/hooks/useTrackedFlight";
import {
  adsbSignal,
  aocStatus,
  gsxLink,
  simulatorLink,
  transponderLink,
} from "~/features/flight/model/calculation/quickStatus.calculation";
import {
  AdsbSignal,
  AocStatus,
  GsxLink,
  SimulatorLink,
  TransponderLink,
} from "~/features/flight/model/quickStatus.model";
import { TRANSPONDER_CLOCK_TICK_MS, type TransponderStatus } from "~/features/flight/model/transponderStatus.model";
import { useNow } from "~/shared/hooks/useNow";
import { FIGURE_LABEL } from "~/shared/ui/Display/FigureLabel";

type Reading = {
  state: string;
  text: string;
  pulse?: boolean;
};

const OK = "text-green-700 dark:text-green-400";
const WARNING = "text-amber-700 dark:text-amber-400";
const ERROR = "text-red-600 dark:text-red-400";
const PENDING = "text-sky-700 dark:text-sky-400";
const SILENT = "text-gray-400 dark:text-gray-500";

const AOC_READINGS: Record<AocStatus, Reading> = {
  [AocStatus.Connected]: { state: "Connected", text: OK },
  [AocStatus.Connecting]: { state: "Connecting", text: PENDING, pulse: true },
  [AocStatus.Error]: { state: "Error", text: ERROR },
};

const ADSB_READINGS: Record<AdsbSignal, Reading> = {
  [AdsbSignal.Online]: { state: "Online", text: OK },
  [AdsbSignal.Offline]: { state: "Offline", text: WARNING },
  [AdsbSignal.NoSignal]: { state: "No signal", text: SILENT },
};

const TRANSPONDER_READINGS: Record<TransponderLink, Reading> = {
  [TransponderLink.Online]: { state: "Online", text: OK },
  [TransponderLink.Offline]: { state: "Offline", text: WARNING },
  [TransponderLink.NoSignal]: { state: "No signal", text: SILENT },
};

const SIMULATOR_READINGS: Record<SimulatorLink, Reading> = {
  [SimulatorLink.Connected]: { state: "Connected", text: OK },
  [SimulatorLink.Disconnected]: { state: "Disconnected", text: WARNING },
  [SimulatorLink.Unknown]: { state: "Unknown", text: SILENT },
};

const GSX_READINGS: Record<GsxLink, Reading> = {
  [GsxLink.Connected]: { state: "Connected", text: OK },
  [GsxLink.NotFound]: { state: "Not found", text: WARNING },
  [GsxLink.Unsupported]: { state: "Unsupported", text: ERROR },
  [GsxLink.Off]: { state: "Off", text: SILENT },
  [GsxLink.Unknown]: { state: "Unknown", text: SILENT },
};

type StatusReadingProps = {
  label: string;
  description: string;
  reading: Reading;
};

function StatusReading({ label, description, reading }: StatusReadingProps) {
  return (
    <div title={`${description}: ${reading.state}`}>
      <dt
        className={twMerge(
          FIGURE_LABEL,
          "font-medium",
          reading.text,
          reading.pulse === true && "motion-safe:animate-pulse",
        )}
      >
        {label}
        <span className="sr-only">, {description}</span>
      </dt>
      <dd className="sr-only">{reading.state}</dd>
    </div>
  );
}

const STATUS_LINE = "flex items-center gap-x-3";

type UserSystemsProps = {
  status: TransponderStatus | null;
  aoc: AocStatus;
};

function UserSystems({ status, aoc }: UserSystemsProps) {
  const now = useNow(TRANSPONDER_CLOCK_TICK_MS);
  const link = transponderLink(status, aoc, now);

  return (
    <dl className={STATUS_LINE}>
      <StatusReading label="XPNDR" description="Transponder on your PC" reading={TRANSPONDER_READINGS[link]} />
      <StatusReading
        label="SIM"
        description="Transponder’s link to your flight simulator"
        reading={SIMULATOR_READINGS[simulatorLink(status, link)]}
      />
      <StatusReading
        label="GSX"
        description="Transponder’s link to GSX"
        reading={GSX_READINGS[gsxLink(status, link)]}
      />
    </dl>
  );
}

type Props = {
  className?: string;
};

export function FlightQuickStatus({ className }: Props) {
  const { flight, loadsheets, connectionStatus, reconnect, gsxSettings, transponderStatus } = useTrackedFlight();
  const { flightPath } = useAdsbData();

  if (!flight) {
    return null;
  }

  const aoc = aocStatus(connectionStatus);
  const signal = adsbSignal(flight.status, loadsheets.final !== null, flightPath.length > 0);

  return (
    <div className={twMerge("flex flex-wrap items-center gap-3", className)}>
      <div className="flex flex-col gap-1">
        <dl className={STATUS_LINE}>
          <StatusReading label="AOC" description="Live link to airline operations" reading={AOC_READINGS[aoc]} />
          <StatusReading label="ADS-B" description="Live aircraft position feed" reading={ADSB_READINGS[signal]} />
        </dl>
        {gsxSettings?.integrationEnabled === true && <UserSystems status={transponderStatus} aoc={aoc} />}
      </div>
      {connectionStatus === "lost" && (
        <Button size="xs" color="light" onClick={reconnect}>
          <FaRotateRight className="mr-1.5" size={12} aria-hidden={true} />
          Retry
        </Button>
      )}
    </div>
  );
}
