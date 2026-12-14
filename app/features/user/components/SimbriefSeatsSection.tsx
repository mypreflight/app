import { SimbriefSeatsPanel } from "~/features/user/components/SimbriefSeatsPanel";
import { useSimbriefSettings } from "~/features/user/hooks/useSimbriefSettings";
import { simbriefSeatsSectionId } from "~/features/user/model/simbriefSettings.model";

export function SimbriefSeatsSection() {
  const simbrief = useSimbriefSettings();

  return (
    <div id={simbriefSeatsSectionId} className="scroll-mt-20">
      <SimbriefSeatsPanel simbrief={simbrief} />
    </div>
  );
}
