import React from "react";
import { LuRefreshCw } from "react-icons/lu";
import { NoticePanel } from "~/features/flight/components/Dashboard/Tracking/Progress/NoticePanel";
import { useManifestVersionNotice } from "~/features/flight/hooks/useManifestVersionNotice";
import { FormattedIcaoDate } from "~/shared/ui/Date/FormattedIcaoDate";
import { FormattedIcaoTime } from "~/shared/ui/Date/FormattedIcaoTime";

type Props = {
  flightId: string;
  issuedAt: string;
};

export function NewManifestVersionNotice({ flightId, issuedAt }: Props) {
  const { shown, dismiss } = useManifestVersionNotice(flightId, issuedAt);

  if (!shown) {
    return null;
  }

  const date = new Date(issuedAt);

  return (
    <NoticePanel
      tone="info"
      icon={LuRefreshCw}
      title="New manifest version available"
      description={
        <>
          Operations issued a new version of the passenger manifest on <FormattedIcaoDate date={date} /> at{" "}
          <FormattedIcaoTime date={date} />, after check-in. Names, seats and special requests may differ from the ones
          you were briefed on.
        </>
      }
      onDismiss={dismiss}
    />
  );
}
