import React, { type ReactNode } from "react";
import { DebriefTile } from "~/features/debrief/components/Section/DebriefTile";
import type { RunwaySpan } from "~/features/debrief/model/debrief.model";
import { useElementSize } from "~/shared/hooks/useElementSize";

const LEAST_MEASURED_ROOM = 86;

type Props = {
  note?: string;
  controls: ReactNode;
  spans: RunwaySpan[];
  isFitted?: boolean;
  children: (spans: RunwaySpan[]) => ReactNode;
};

export function RunwayTile({ note, controls, spans, isFitted = false, children }: Props) {
  const { ref, height } = useElementSize<HTMLDivElement>();
  const isShort = isFitted && height > 0 && height < LEAST_MEASURED_ROOM;

  return (
    <DebriefTile
      title="On the runway"
      scale={isShort ? spans.map(({ summary }) => summary).join(", ") : note}
      controls={controls}
      className="flex-1"
    >
      <div ref={ref} className="min-h-0 flex-1">
        {children(isShort ? [] : spans)}
      </div>
    </DebriefTile>
  );
}
