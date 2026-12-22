import { AbnormalActions } from "~/features/flight/components/Briefing/AbnormalActions";

type Props = {
  canDeclareEmergency: boolean;
  canReportDiversion: boolean;
  onDeclareEmergency: () => void;
  onReportDiversion: () => void;
};

export function FlightBottomBar({
  canDeclareEmergency,
  canReportDiversion,
  onDeclareEmergency,
  onReportDiversion,
}: Props) {
  return (
    <section aria-label="Abnormal situations" className="flex h-15 w-46 flex-col justify-center">
      <AbnormalActions
        canDeclareEmergency={canDeclareEmergency}
        canReportDiversion={canReportDiversion}
        onDeclareEmergency={onDeclareEmergency}
        onReportDiversion={onReportDiversion}
        cancel={null}
        stacked={true}
      />
    </section>
  );
}
