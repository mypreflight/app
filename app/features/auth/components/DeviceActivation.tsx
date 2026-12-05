import { useSearchParams } from "react-router";
import { useAuth } from "~/app-state/useAuth";
import { DeviceActivationCard } from "~/features/auth/components/DeviceActivationCard";
import { useDeviceActivation } from "~/features/auth/hooks/useDeviceActivation";
import { formatUserCode, normalizeUserCode } from "~/features/auth/model/mapper/deviceUserCode.mapper";
import { UserRole } from "~/features/user";

const userCodeParam = "code";

export function DeviceActivation() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { user, signOut } = useAuth();
  const isPilot = user?.role === UserRole.CabinCrew;
  const normalized = normalizeUserCode(searchParams.get(userCodeParam));
  const userCode = normalized === null ? null : formatUserCode(normalized);
  const { state, retry, decide } = useDeviceActivation(isPilot ? userCode : null);

  if (user === null) {
    return null;
  }

  return (
    <DeviceActivationCard
      state={isPilot ? state : { status: "needsPilot" }}
      account={user.email}
      onSubmitCode={(code) => setSearchParams({ [userCodeParam]: code })}
      onDecide={decide}
      onRetry={retry}
      onEnterAnotherCode={() => setSearchParams({})}
      onSignOut={signOut}
    />
  );
}
