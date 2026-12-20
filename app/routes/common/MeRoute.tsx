import { useAuth } from "~/app-state/useAuth";
import { usePendingChangeRequestCount } from "~/features/change-request/hooks/usePendingChangeRequests";
import { usePostcards } from "~/features/postcard/hooks/usePostcards";
import { MorePage } from "~/shared/ui/MorePage/MorePage";
import { profileGroups } from "~/shared/ui/MorePage/profileGroups";

export default function MeRoute() {
  const { user } = useAuth();
  const { waiting } = usePostcards();
  const dataChangesWaiting = usePendingChangeRequestCount();

  if (user === null) {
    return null;
  }

  return <MorePage groups={profileGroups(user.role, { postcards: waiting.length, dataChanges: dataChangesWaiting })} />;
}
