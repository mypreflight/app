import { LuChartSpline, LuX } from "react-icons/lu";
import type { FlightVerticalProfile } from "~/features/flight/components/Dashboard/Tracking/Profile/useVerticalProfile";
import { FlightProfilePanel } from "~/features/flight/components/Profile/FlightProfilePanel";
import { ProfileReadout } from "~/features/flight/components/Profile/ProfileReadout";
import { MapControlButton, MapControlGroup } from "~/shared/ui/Map/MapControl";

type ToggleProps = {
  isOpen: boolean;
  onToggle: () => void;
};

/** The profile is away until the pilot asks for it. */
export function ProfileToggle({ isOpen, onToggle }: ToggleProps) {
  return (
    <MapControlGroup label="Vertical profile">
      <MapControlButton
        icon={<LuChartSpline aria-hidden={true} />}
        className="text-gray-700 dark:text-gray-200"
        aria-expanded={isOpen}
        onClick={onToggle}
      >
        <span className="max-sm:sr-only">Vertical profile</span>
      </MapControlButton>
    </MapControlGroup>
  );
}

type Props = {
  profile: FlightVerticalProfile;
  cursorIndex: number | null;
  onCursorChange: (index: number | null) => void;
  onClose: () => void;
};

export function TrackingProfile({ profile, cursorIndex, onCursorChange, onClose }: Props) {
  const { flight, path, planned } = profile;

  return (
    <FlightProfilePanel
      readout={
        <ProfileReadout path={path} point={cursorIndex === null ? null : (path[cursorIndex] ?? null)} idle="latest" />
      }
      actions={
        <button
          type="button"
          aria-label="Close the vertical profile"
          onClick={onClose}
          className="flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-full bg-gray-100 text-gray-600 hover:bg-gray-200 focus-visible:outline-2 focus-visible:outline-indigo-500 pointer-coarse:size-11 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700"
        >
          <LuX aria-hidden={true} className="size-4" />
        </button>
      }
      path={path}
      timesheet={flight.timesheet}
      planned={planned}
      cursorIndex={cursorIndex}
      onCursorChange={onCursorChange}
    />
  );
}
