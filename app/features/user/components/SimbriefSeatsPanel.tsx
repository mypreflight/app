import { FaCircleExclamation } from "react-icons/fa6";
import { SettingSwitch } from "~/features/user/components/SettingSwitch";
import type { SimbriefSettingsControl } from "~/features/user/hooks/useSimbriefSettings";
import { simbriefSeatsSetting, simbriefSettingsLoadFailureMessage } from "~/features/user/model/simbriefSettings.model";
import { RecordNote } from "~/shared/ui/Record/RecordNote";
import { RecordRow } from "~/shared/ui/Record/RecordRow";

type Props = {
  simbrief: SimbriefSettingsControl;
};

type FailureMessageProps = {
  children: string;
};

function FailureMessage({ children }: FailureMessageProps) {
  return (
    <p
      role="alert"
      className="mt-3 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-pretty text-sm text-red-700 dark:border-red-900 dark:bg-red-900/40 dark:text-red-300"
    >
      <FaCircleExclamation aria-hidden className="mt-0.5 shrink-0" />
      <span>{children}</span>
    </p>
  );
}

export function SimbriefSeatsPanel({ simbrief }: Props) {
  const { settings, loadFailed, saveFailure, changeRefusal } = simbrief;
  const { label, noteWhenOff, noteWhenOn } = simbriefSeatsSetting;

  if (loadFailed) {
    return (
      <RecordRow label={label}>
        <FailureMessage>{simbriefSettingsLoadFailureMessage}</FailureMessage>
      </RecordRow>
    );
  }

  const refused = settings?.refusePlansAboveSeatCapacity ?? false;

  return (
    <RecordRow
      label={label}
      keepActionBeside
      action={
        <SettingSwitch
          label={label}
          checked={settings === null ? null : refused}
          sizing="md"
          onChange={changeRefusal}
        />
      }
    >
      <RecordNote>{refused ? noteWhenOn : noteWhenOff}</RecordNote>

      {saveFailure !== null && <FailureMessage>{saveFailure}</FailureMessage>}
    </RecordRow>
  );
}
