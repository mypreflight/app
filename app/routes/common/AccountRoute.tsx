import { useAuth } from "~/app-state/useAuth";
import { DiscordAccountSection } from "~/features/auth/components/DiscordAccountSection";
import { GoogleAccountSection } from "~/features/auth/components/GoogleAccountSection";
import { SignedInDevicesSection } from "~/features/auth/components/SignedInDevicesSection";
import { UserRole } from "~/features/user";
import { AccountIdentity } from "~/features/user/components/AccountIdentity";
import { EmailSection } from "~/features/user/components/EmailSection";
import { GsxSection } from "~/features/user/components/GsxSection";
import { PasswordSection } from "~/features/user/components/PasswordSection";
import { SimbriefSeatsSection } from "~/features/user/components/SimbriefSeatsSection";
import { SimbriefSection } from "~/features/user/components/SimbriefSection";
import { SourcePreferenceSection } from "~/features/user/components/SourcePreferenceSection";
import { usePageTitle } from "~/shared/hooks/usePageTitle";
import { Container } from "~/shared/ui/Layout/Container";
import { SectionHeader } from "~/shared/ui/Section/SectionHeader";

export default function AccountRoute() {
  usePageTitle("Account");
  const { user } = useAuth();

  if (user === null) {
    return null;
  }

  const isPilot = user.role === UserRole.CabinCrew;

  return (
    <div className="mx-auto w-full max-w-xl">
      <SectionHeader title="Account" />

      <Container className="gap-0" padding="none">
        <AccountIdentity user={user} />
        <EmailSection />
        <PasswordSection />
        <GoogleAccountSection />
        {isPilot && <DiscordAccountSection />}
        <SignedInDevicesSection />
        <SimbriefSection />
        {isPilot && <SimbriefSeatsSection />}
        <SourcePreferenceSection preference="defaultWeatherSource" />
        <SourcePreferenceSection preference="defaultAtisSource" />
        {isPilot && <GsxSection />}
      </Container>
    </div>
  );
}
