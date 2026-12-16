import { useFormikContext } from "formik";
import type { FilledSchedule } from "~/features/flight/model/flight.model";
import { getTimeDifferenceInHours, getTimeDifferenceInMinutes } from "~/shared/lib/time";
import { ManagedDateTimeInputBlock } from "~/shared/ui/Form/Managed/ManagedDateTimeInputBlock";

const NO_TIME = "—";
const NEGATIVE = "text-red-700 dark:text-red-400";

function minutesBetween(from: Date | null, to: Date | null): string {
  return from instanceof Date && to instanceof Date ? `${getTimeDifferenceInMinutes(from, to)} minutes` : NO_TIME;
}

function hoursBetween(from: Date | null, to: Date | null): string {
  return from instanceof Date && to instanceof Date ? `${getTimeDifferenceInHours(from, to)} hours` : NO_TIME;
}

function colorOf(difference: string): string {
  return difference.startsWith("-") ? NEGATIVE : "";
}

export function UpdateFlightScheduleForm() {
  const { values } = useFormikContext<FilledSchedule>();

  const taxiOutTime = minutesBetween(values.offBlockTime, values.takeoffTime);
  const airTime = hoursBetween(values.takeoffTime, values.arrivalTime);
  const taxiInTime = minutesBetween(values.arrivalTime, values.onBlockTime);
  const blockTime = hoursBetween(values.offBlockTime, values.onBlockTime);

  return (
    <div className="space-y-4">
      <ManagedDateTimeInputBlock field="offBlockTime" label="Off-block time [zulu]" autoComplete="off" required />

      <p className=" text-sm">
        <span>Taxi out: </span>
        <span className={`font-bold ${colorOf(taxiOutTime)}`}>{taxiOutTime}</span>
      </p>

      <ManagedDateTimeInputBlock field="takeoffTime" label="Takeoff time [zulu]" autoComplete="off" required />

      <p className="text-sm">
        <span>Air time: </span>
        <span className={`font-bold ${colorOf(airTime)}`}>{airTime}</span>
      </p>

      <ManagedDateTimeInputBlock field="arrivalTime" label="Arrival time [zulu]" autoComplete="off" required />

      <p className="text-sm">
        <span>Taxi in: </span>
        <span className={`font-bold ${colorOf(taxiInTime)}`}>{taxiInTime}</span>
      </p>

      <ManagedDateTimeInputBlock field="onBlockTime" label="On-block time [zulu]" autoComplete="off" required />

      <p className="text-sm">
        <span>Block time: </span>
        <span className="font-bold">{blockTime}</span>
      </p>
    </div>
  );
}
