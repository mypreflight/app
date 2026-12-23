import React from "react";
import { twMerge } from "tailwind-merge";
import { ArcDial } from "~/features/debrief/components/Instrument/ArcDial";
import { AttitudeDial } from "~/features/debrief/components/Instrument/AttitudeDial";
import { Instrument } from "~/features/debrief/components/Instrument/Instrument";
import { OffsetDial } from "~/features/debrief/components/Instrument/OffsetDial";
import type { RunwayFrame, TracePoint } from "~/features/debrief/model/debrief.model";
import {
  describeBank,
  describeSide,
  figure,
  formatAngle,
  formatMoment,
} from "~/features/debrief/model/mapper/debriefFigures.mapper";
import { type PlotDomain, PlotTone } from "~/features/debrief/model/plot.model";
import { TINTED_TILE } from "~/shared/ui/Layout/tintedCardLayout";

const SPEED_STEP = 40;
const LEAST_SPEED_TOP = 200;
const LOAD_DOMAIN: PlotDomain = [0.5, 2];

type Props = {
  keyPoint: TracePoint;
  pitch: number | null;
  bank: number | null;
  peakG: TracePoint | null;
  frame: RunwayFrame;
  offset: number;
  offsetLabel: string;
};

export function PartInstruments({ keyPoint, pitch, bank, peakG, frame, offset, offsetLabel }: Props) {
  const { indicatedAirspeed, groundSpeed } = keyPoint.moment;
  const fastest = Math.max(LEAST_SPEED_TOP, indicatedAirspeed ?? 0, groundSpeed ?? 0);
  const load = peakG?.moment.gForce ?? null;

  return (
    <div className={twMerge(TINTED_TILE, "shrink-0 px-2 py-1.5")}>
      <div className="@container/dials">
        <div className="grid grid-cols-2 gap-x-1.5 gap-y-1.5 @min-[20rem]/dials:grid-cols-4">
          <Instrument label="Pitch" value={formatAngle(pitch)} note={describeBank(bank)}>
            <AttitudeDial pitch={pitch} bank={bank} />
          </Instrument>
          <Instrument
            label="Speed"
            value={figure(indicatedAirspeed)}
            unit="kt"
            note={groundSpeed === null ? undefined : `${figure(groundSpeed)} GS`}
          >
            <ArcDial
              tone={PlotTone.Speed}
              domain={[0, Math.ceil(fastest / SPEED_STEP) * SPEED_STEP]}
              step={SPEED_STEP}
              from={0}
              value={indicatedAirspeed}
              second={groundSpeed}
            />
          </Instrument>
          <Instrument
            label="Peak G"
            value={figure(load, 2)}
            note={peakG === null ? undefined : formatMoment(peakG.at - keyPoint.at)}
          >
            <ArcDial tone={PlotTone.Load} domain={LOAD_DOMAIN} step={0.25} from={1} value={load} />
          </Instrument>
          {frame.runway !== null && (
            <Instrument label={offsetLabel} value={figure(Math.abs(offset), 1)} unit="m" note={describeSide(offset)}>
              <OffsetDial right={offset} runwayWidth={frame.width} />
            </Instrument>
          )}
        </div>
      </div>
    </div>
  );
}
