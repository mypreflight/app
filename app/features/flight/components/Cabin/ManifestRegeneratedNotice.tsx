import React from "react";
import { LuRefreshCw } from "react-icons/lu";
import { NoticePanel } from "~/features/flight/components/Dashboard/Tracking/Progress/NoticePanel";
import { FormattedIcaoDate } from "~/shared/ui/Date/FormattedIcaoDate";
import { FormattedIcaoTime } from "~/shared/ui/Date/FormattedIcaoTime";

type Props = {
  at: string;
};

export function ManifestRegeneratedNotice({ at }: Props) {
  const date = new Date(at);

  return (
    <NoticePanel
      tone="info"
      icon={LuRefreshCw}
      title="Passenger manifest regenerated"
      description={
        <>
          Operations drew it again on <FormattedIcaoDate date={date} /> at <FormattedIcaoTime date={date} />, after
          check-in. Names, seats and special requests may differ from the ones you were first briefed on.
        </>
      }
    />
  );
}
