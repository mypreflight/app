import React, { useId } from "react";
import { twMerge } from "tailwind-merge";
import {
  boxPath,
  type SceneStand,
  standScene,
} from "~/features/parking-position/model/calculation/standScene.calculation";
import type { AircraftPlan, PlanBox, StandAircraft } from "~/features/parking-position/model/standAircraft.model";
import type { StandBridge, StandScene } from "~/features/parking-position/model/standScene.model";

const TONES = [
  "[--g0:var(--color-white)] [--g50:var(--color-gray-50)] [--g100:var(--color-gray-100)]",
  "[--g200:var(--color-gray-200)] [--g300:var(--color-gray-300)] [--g400:var(--color-gray-400)]",
  "[--g500:var(--color-gray-500)] [--g600:var(--color-gray-600)] [--g700:var(--color-gray-700)]",
  "[--g800:var(--color-gray-800)]",
  "dark:[--g0:var(--color-gray-200)] dark:[--g50:var(--color-gray-300)] dark:[--g100:var(--color-gray-300)]",
  "dark:[--g200:var(--color-gray-400)] dark:[--g300:var(--color-gray-500)] dark:[--g400:var(--color-gray-600)]",
  "dark:[--g500:var(--color-gray-700)] dark:[--g600:var(--color-gray-800)] dark:[--g700:var(--color-gray-900)]",
  "dark:[--g800:var(--color-gray-950)]",
  "[--plate:color-mix(in_oklab,var(--color-indigo-100)_80%,transparent)]",
  "dark:[--plate:color-mix(in_oklab,var(--color-indigo-900)_45%,transparent)]",
].join(" ");

const EXIT_ARROW = "M0 -6.4L1.4 -4.2L0.5 -4.2L0.5 -2.6L-0.5 -2.6L-0.5 -4.2L-1.4 -4.2Z";

type Props = {
  stand: SceneStand;
  aircraft: StandAircraft;
  className?: string;
};

export function StandIllustration({ stand, aircraft, className }: Props) {
  const clip = `${useId().replace(/[^a-zA-Z0-9]/g, "")}-stand`;
  const scene = standScene(stand, aircraft);
  const { width, height, radius, scale: k, plan, placement } = scene;

  return (
    <svg
      aria-hidden={true}
      focusable={false}
      viewBox={`0 0 ${width.toFixed(2)} ${height.toFixed(2)}`}
      className={twMerge(TONES, className)}
    >
      <defs>
        <clipPath id={clip}>
          <rect width={width} height={height} rx={radius} />
        </clipPath>
      </defs>
      <rect width={width} height={height} rx={radius} fill="var(--plate)" />
      <g clipPath={`url(#${clip})`}>
        <rect width={width} height={height} fill="var(--g300)" fillOpacity={0.55} />
        <g transform={`scale(${k})`}>
          <Ground scene={scene} />
        </g>
        <path
          d={scene.safetyLines}
          transform={placement}
          fill="none"
          stroke="var(--g400)"
          strokeWidth={0.22 * k}
          strokeDasharray={`${1.2 * k} ${0.8 * k}`}
        />
        <path d={scene.taxiLines} fill="none" stroke="var(--g600)" strokeWidth={0.35 * k} />
        {scene.exitArrow && <path d={EXIT_ARROW} transform={`${placement} scale(${k})`} fill="var(--g600)" />}
        {scene.walkway !== null && <path d={scene.walkway} fill="var(--g0)" />}
        {scene.hydrantPit !== null && (
          <circle cx={scene.hydrantPit[0]} cy={scene.hydrantPit[1]} r={0.55} transform={placement} fill="var(--g500)" />
        )}
        <g transform={`scale(${k})`}>
          {scene.terminal === "facing" && <FacingTerminal />}
          {scene.terminal === "alongside" && <AlongsideTerminal />}
        </g>
        {scene.walkwayDoor !== null && <path d={boxPath(scene.walkwayDoor)} fill="var(--g600)" />}
        <g fill="var(--g500)" fillOpacity={0.22}>
          <path transform={scene.shadowPlacement} d={plan.wings + plan.tailplane + plan.fuselage + plan.engines} />
          {scene.equipmentShadow !== "" && <path transform={scene.shadowPlacement} d={scene.equipmentShadow} />}
          {scene.bridge !== null && (
            <g transform={scene.shadowOffset}>
              <path d={scene.bridge.outerTunnel + scene.bridge.innerTunnel + scene.bridge.cab} />
              <circle cx={scene.bridge.rotunda[0]} cy={scene.bridge.rotunda[1]} r={1.9} />
            </g>
          )}
        </g>
        <g transform={placement}>
          <AircraftShape plan={plan} />
        </g>
        <g transform={placement}>
          <Equipment scene={scene} />
        </g>
        {scene.bridge !== null && <Bridge bridge={scene.bridge} />}
        <Guidance scene={scene} />
      </g>
    </svg>
  );
}

type GroundProps = {
  scene: StandScene;
};

function Ground({ scene }: GroundProps) {
  return (
    <>
      {scene.serviceRoad !== null && <ServiceRoad top={scene.serviceRoad} />}
      <path d="M0 58.6H46" stroke="var(--g600)" strokeWidth={0.35} />
      {scene.topTaxiLane && <path d="M0 2.5H46" stroke="var(--g600)" strokeWidth={0.35} />}
      {scene.lightMast && (
        <>
          <path
            d="M4.4 9.6L8.6 12.8"
            stroke="var(--g500)"
            strokeOpacity={0.3}
            strokeWidth={0.5}
            strokeLinecap="round"
          />
          <circle cx={4.4} cy={9.6} r={0.75} fill="var(--g500)" />
        </>
      )}
    </>
  );
}

type ServiceRoadProps = {
  top: number;
};

function ServiceRoad({ top }: ServiceRoadProps) {
  return (
    <>
      <rect y={top} width={46} height={4} fill="var(--g400)" fillOpacity={0.55} />
      <path d={`M0 ${top + 2}H46`} stroke="var(--g0)" strokeWidth={0.22} strokeDasharray="1.6 1.2" />
      <path d={`M0 ${top + 0.2}H46M0 ${top + 3.8}H46`} stroke="var(--g0)" strokeWidth={0.15} />
    </>
  );
}

function FacingTerminal() {
  return (
    <>
      <rect width={46} height={7} fill="var(--g400)" />
      <rect y={6.3} width={46} height={0.7} fill="var(--g500)" />
      <rect x={3} y={1.6} width={6} height={3} fill="var(--g300)" />
      <rect x={33} y={1.4} width={3.6} height={3.6} fill="var(--g300)" />
      <rect x={38} y={1.4} width={3.6} height={3.6} fill="var(--g300)" />
      <rect x={16} y={2.4} width={10} height={1} fill="var(--g500)" fillOpacity={0.5} />
    </>
  );
}

function AlongsideTerminal() {
  return (
    <>
      <rect width={6.5} height={61.33} fill="var(--g400)" />
      <rect x={5.8} width={0.7} height={61.33} fill="var(--g500)" />
      <rect x={1.4} y={22} width={3} height={6} fill="var(--g300)" />
      <rect x={1.4} y={44} width={3} height={4.5} fill="var(--g300)" />
    </>
  );
}

type AircraftShapeProps = {
  plan: AircraftPlan;
};

function AircraftShape({ plan }: AircraftShapeProps) {
  const wings = (
    <>
      <path d={plan.wings} fill="var(--g100)" stroke="var(--g400)" strokeWidth={0.14} strokeLinejoin="round" />
      <path d={plan.engines} fill="var(--g200)" stroke="var(--g400)" strokeWidth={0.14} />
      <path d={plan.intakes} stroke="var(--g500)" strokeWidth={plan.intakeWidth} />
    </>
  );
  const tail = (
    <path d={plan.tailplane} fill="var(--g100)" stroke="var(--g400)" strokeWidth={0.14} strokeLinejoin="round" />
  );

  return (
    <>
      {!plan.highWing && wings}
      {!plan.tTail && tail}
      <path d={plan.fuselage} fill="var(--g0)" stroke="var(--g400)" strokeWidth={0.14} />
      {plan.upperDeck !== null && <path d={plan.upperDeck} fill="var(--g50)" stroke="var(--g400)" strokeWidth={0.2} />}
      <path d={plan.fin} fill="var(--g300)" />
      <path d={plan.windscreen} fill="var(--g600)" />
      {plan.highWing && wings}
      {plan.propellers.flatMap(({ x, y, radius }) =>
        [x, -x].map((cx) => (
          <React.Fragment key={cx}>
            <ellipse cx={cx} cy={y} rx={radius} ry={0.24} fill="var(--g400)" fillOpacity={0.55} />
            <circle cx={cx} cy={y + 0.05} r={0.34} fill="var(--g600)" />
          </React.Fragment>
        )),
      )}
      {plan.tTail && tail}
    </>
  );
}

type EquipmentProps = {
  scene: StandScene;
};

function Equipment({ scene }: EquipmentProps) {
  return (
    <>
      {scene.dispenser !== null && scene.hydrantPit !== null && (
        <Dispenser box={scene.dispenser} pit={scene.hydrantPit} />
      )}
      {scene.tanker !== null && <Tanker box={scene.tanker} />}
      {scene.bus !== null && <Bus box={scene.bus} />}
      {scene.stairs !== null && <Stairs door={scene.stairs.door} length={scene.stairs.length} />}
    </>
  );
}

type DispenserProps = {
  box: PlanBox;
  pit: readonly [number, number];
};

function Dispenser({ box, pit }: DispenserProps) {
  const [x0, y0, x1, y1] = box;

  return (
    <>
      <path d={boxPath(box)} fill="var(--g500)" />
      <path d={boxPath([x0, y0, x1, y0 + 1.4])} fill="var(--g700)" />
      <path
        d={`M${x1} ${y1 - 1.4}Q${x1 + 1.1} ${y1 - 1.4} ${pit[0]} ${pit[1]}`}
        fill="none"
        stroke="var(--g700)"
        strokeWidth={0.22}
      />
    </>
  );
}

type TankerProps = {
  box: PlanBox;
};

function Tanker({ box }: TankerProps) {
  const [x0, y0, x1, y1] = box;

  return (
    <>
      <path d={boxPath([x0 + 0.1, y0, x1 - 0.1, y0 + 2.6])} fill="var(--g600)" />
      <path d={boxPath([x0 + 0.1, y0, x1 - 0.1, y0 + 0.8])} fill="var(--g800)" />
      <rect
        x={x0}
        y={y0 + 2.9}
        width={x1 - x0}
        height={y1 - y0 - 2.9}
        rx={1.1}
        fill="var(--g300)"
        stroke="var(--g500)"
        strokeWidth={0.18}
      />
      <path d={`M${x0} ${y0 + 5.8}H${x1}M${x0} ${y0 + 8.7}H${x1}`} stroke="var(--g500)" strokeWidth={0.18} />
    </>
  );
}

type BusProps = {
  box: PlanBox;
};

function Bus({ box }: BusProps) {
  const [x0, y0, x1, y1] = box;

  return (
    <>
      <rect
        x={x0}
        y={y0}
        width={x1 - x0}
        height={y1 - y0}
        rx={0.6}
        fill="var(--g400)"
        stroke="var(--g500)"
        strokeWidth={0.18}
      />
      <path d={boxPath([x0 + 0.2, y0 + 0.1, x1 - 0.2, y0 + 0.9])} fill="var(--g800)" />
      <path
        d={boxPath([x0 + 0.8, y0 + 3.2, x1 - 0.8, y0 + 4.8]) + boxPath([x0 + 0.8, y0 + 8, x1 - 0.8, y0 + 9.6])}
        fill="var(--g300)"
      />
    </>
  );
}

type StairsProps = {
  door: readonly [number, number];
  length: number;
};

function Stairs({ door, length }: StairsProps) {
  const [dx, dy] = door;
  const outer = dx - length;
  const steps = Array.from({ length: Math.round((length - 1.6) / 0.5) }, (_, index) => dx - 1.5 - index * 0.5)
    .map((x) => `M${x.toFixed(2)} ${dy - 0.9}V${dy + 0.9}`)
    .join("");

  return (
    <>
      <path d={boxPath([outer, dy - 1.1, dx - 0.2, dy + 1.1])} fill="var(--g500)" />
      <path d={boxPath([dx - 1.4, dy - 1.1, dx - 0.2, dy + 1.1])} fill="var(--g700)" />
      <path d={steps} stroke="var(--g300)" strokeWidth={0.16} />
      <path
        d={`M${outer} ${dy - 1.05}H${dx - 0.2}M${outer} ${dy + 1.05}H${dx - 0.2}`}
        stroke="var(--g700)"
        strokeWidth={0.22}
      />
    </>
  );
}

type BridgeProps = {
  bridge: StandBridge;
};

function Bridge({ bridge }: BridgeProps) {
  return (
    <>
      <path d={bridge.fixed} fill="var(--g400)" />
      <circle
        cx={bridge.rotunda[0]}
        cy={bridge.rotunda[1]}
        r={1.9}
        fill="var(--g400)"
        stroke="var(--g500)"
        strokeWidth={0.2}
      />
      <path d={bridge.outerTunnel} fill="var(--g300)" stroke="var(--g500)" strokeWidth={0.2} />
      <path d={bridge.innerTunnel} fill="var(--g200)" stroke="var(--g500)" strokeWidth={0.2} />
      <path d={bridge.wheels} fill="var(--g600)" />
      <path d={bridge.cab} fill="var(--g500)" />
    </>
  );
}

type GuidanceProps = {
  scene: StandScene;
};

function Guidance({ scene }: GuidanceProps) {
  const k = scene.scale;
  const size = 1.7 * k;

  return (
    <>
      {scene.vdgs?.mount === "facade" && (
        <g transform={`translate(${scene.vdgs.at[0]} 0) scale(${k})`}>
          <rect x={-1.8} y={5.4} width={3.6} height={1.8} rx={0.3} fill="var(--g700)" />
          <rect x={-1.3} y={6.7} width={2.6} height={0.5} fill="var(--g300)" />
        </g>
      )}
      {scene.vdgs?.mount === "pole" && (
        <g transform={`translate(${scene.vdgs.at[0]} ${scene.vdgs.at[1]}) rotate(${scene.angle}) scale(${k})`}>
          <path d="M0 0.4L2.6 3.4" stroke="var(--g500)" strokeOpacity={0.3} strokeWidth={0.6} strokeLinecap="round" />
          <rect x={-1.8} y={-0.9} width={3.6} height={1.8} rx={0.3} fill="var(--g700)" />
          <rect x={-1.3} y={0.4} width={2.6} height={0.5} fill="var(--g300)" />
        </g>
      )}
      {scene.marshaller !== null && (
        <>
          <g transform={`translate(${scene.marshaller[0]} ${scene.marshaller[1]}) scale(${size})`}>
            <path d="M-0.5 0.3L2.3 3.9L3.3 3.3L0.5 -0.3Z" fill="var(--g500)" fillOpacity={0.3} />
          </g>
          <g
            transform={`translate(${scene.marshaller[0]} ${scene.marshaller[1]}) rotate(${scene.angle}) scale(${size})`}
          >
            <path d="M-2.3 0H2.3" stroke="var(--g700)" strokeWidth={0.6} strokeLinecap="round" />
            <path d="M-2.3 0L-3.5 -1.2M2.3 0L3.5 -1.2" stroke="var(--g700)" strokeWidth={0.95} strokeLinecap="round" />
            <path d="M-2.3 0L-3.5 -1.2M2.3 0L3.5 -1.2" stroke="var(--g0)" strokeWidth={0.5} strokeLinecap="round" />
            <ellipse cx={0} cy={0.1} rx={1.25} ry={0.8} fill="var(--g500)" />
            <path d="M-1.1 0.1H1.1" stroke="var(--g0)" strokeWidth={0.25} />
            <circle cx={0} cy={-0.05} r={0.55} fill="var(--g800)" />
          </g>
        </>
      )}
    </>
  );
}
