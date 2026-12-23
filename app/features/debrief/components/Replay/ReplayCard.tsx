import { Button } from "flowbite-react";
import React, { lazy, Suspense, useMemo, useState } from "react";
import { LuPause, LuPlay } from "react-icons/lu";
import { CameraSwitch } from "~/features/debrief/components/Replay/CameraSwitch";
import type { Replay } from "~/features/debrief/hooks/useReplay";
import { nearestPoint } from "~/features/debrief/model/calculation/replay.calculation";
import { DebriefPart, type LandingDebrief, type TakeoffDebrief } from "~/features/debrief/model/debrief.model";
import { figure, formatAngle, formatMoment } from "~/features/debrief/model/mapper/debriefFigures.mapper";
import { ReplayCamera, type ReplayWorld } from "~/features/debrief/model/replay.model";
import type { Flight } from "~/features/flight/model/flight.model";
import { operatorFinUrl } from "~/features/operator/components/OperatorFin";
import { standAircraft } from "~/features/parking-position/model/calculation/standAircraft.calculation";
import { skyPhaseAt } from "~/shared/lib/skyPhase";
import { StatBlock } from "~/shared/ui/Display/StatBlock";
import { Container } from "~/shared/ui/Layout/Container";

const ReplayScene = lazy(() =>
  import("~/features/debrief/components/Replay/ReplayScene").then((module) => ({ default: module.ReplayScene })),
);

const KEY_LABELS: Record<DebriefPart, string> = {
  [DebriefPart.Takeoff]: "Lift-off",
  [DebriefPart.Landing]: "Touchdown",
};

type Props = {
  flight: Flight;
  timezone: string;
  part: TakeoffDebrief | LandingDebrief;
  replay: Replay;
};

export function ReplayCard({ flight, timezone, part, replay }: Props) {
  const [camera, setCamera] = useState<ReplayCamera | null>(ReplayCamera.Behind);
  const { closeUp, trace, key, frame } = part;
  const aircraft = standAircraft(flight.aircraft.airframe);
  const operatorCode = flight.operator.icaoCode;
  const world = useMemo<ReplayWorld>(
    () => ({
      frame,
      points: trace,
      keyAt: key.at,
      aircraft,
      finUrl: operatorFinUrl(operatorCode) ?? null,
      sky: skyPhaseAt(timezone, new Date(key.at)),
    }),
    [frame, trace, key, aircraft, operatorCode, timezone],
  );
  const point = nearestPoint(trace, replay.at);
  const { moment } = point;
  const from = closeUp[0].at;
  const to = closeUp[closeUp.length - 1].at;
  const keyLabel = KEY_LABELS[part.part];
  const isLanding = part.part === DebriefPart.Landing;
  const sinkRate = isLanding && point === key ? part.sinkRate : point.sinkRate;
  const verticalRate = sinkRate === null || isLanding ? sinkRate : -sinkRate;

  return (
    <Container padding="none" className="gap-0">
      <h2 className="sr-only">Replay</h2>
      <div className="h-64 bg-gray-100 sm:h-80 lg:h-[26rem] dark:bg-gray-800">
        <Suspense fallback={null}>
          <ReplayScene
            world={world}
            at={replay.at}
            camera={camera}
            keyLabel={keyLabel}
            onTurn={() => setCamera(null)}
          />
        </Suspense>
      </div>
      <div className="flex flex-col gap-4 px-4 py-3.5">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
          <Button color="indigo" size="sm" onClick={replay.toggle} className="w-24">
            {replay.isPlaying ? (
              <LuPause className="me-1.5 size-4" aria-hidden={true} />
            ) : (
              <LuPlay className="me-1.5 size-4" aria-hidden={true} />
            )}
            {replay.isPlaying ? "Pause" : "Play"}
          </Button>
          <input
            type="range"
            aria-label={`Seconds from ${keyLabel.toLowerCase()}`}
            aria-valuetext={formatMoment(replay.at - key.at)}
            min={from}
            max={to}
            step={100}
            value={Math.min(to, Math.max(from, replay.at))}
            onChange={(event) => replay.moveTo(Number(event.target.value))}
            className="h-6 min-w-40 flex-1 cursor-pointer accent-indigo-600 pointer-coarse:h-11 dark:accent-indigo-400"
          />
          <CameraSwitch camera={camera} onChange={setCamera} />
        </div>
        <div className="grid grid-cols-3 gap-x-4 gap-y-3 sm:grid-cols-6">
          <StatBlock label={`From ${keyLabel.toLowerCase()}`} value={formatMoment(replay.at - key.at)} />
          <StatBlock label="Height" value={figure(point.height)} unit="ft" />
          <StatBlock
            label={isLanding ? "Sink rate" : "Climb rate"}
            value={figure(verticalRate)}
            unit={verticalRate === null ? undefined : "fpm"}
          />
          <StatBlock label="Pitch" value={formatAngle(moment.pitch)} />
          <StatBlock label="Indicated speed" value={figure(moment.indicatedAirspeed)} unit="kt" />
          <StatBlock label="G" value={figure(moment.gForce, 2)} />
        </div>
      </div>
    </Container>
  );
}
