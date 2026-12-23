import React, { type PointerEvent, useEffect, useRef, useState } from "react";
import { ReplaySceneDriver } from "~/features/debrief/components/Replay/ReplaySceneDriver";
import {
  CAMERA_ANGLES,
  type CameraAngle,
  type ReplayCamera,
  type ReplayWorld,
} from "~/features/debrief/model/replay.model";
import { useElementSize } from "~/shared/hooks/useElementSize";
import { cubicInOut, lerp } from "~/shared/lib/easing";
import { prefersReducedMotion } from "~/shared/lib/reducedMotion";

const CAMERA_MOVE_MS = 520;
const DEGREES_PER_PIXEL = 0.35;
const LOWEST_ELEVATION = 1;
const HIGHEST_ELEVATION = 88;

type Props = {
  world: ReplayWorld;
  at: number;
  camera: ReplayCamera | null;
  keyLabel: string;
  onTurn: () => void;
};

type Drag = {
  pointerId: number;
  x: number;
  y: number;
  angle: CameraAngle;
};

function shortestTurn(from: number, to: number): number {
  return ((((to - from) % 360) + 540) % 360) - 180;
}

export function ReplayScene({ world, at, camera, keyLabel, onTurn }: Props) {
  const { ref, width, height } = useElementSize<HTMLDivElement>();
  const canvas = useRef<HTMLCanvasElement>(null);
  const label = useRef<HTMLSpanElement>(null);
  const driver = useRef<ReplaySceneDriver | null>(null);
  const drag = useRef<Drag | null>(null);
  const [angle, setAngle] = useState<CameraAngle>(() => CAMERA_ANGLES[camera ?? ("behind" as ReplayCamera)]);
  const [isUnavailable, setIsUnavailable] = useState(false);
  const latestAngle = useRef(angle);
  latestAngle.current = angle;

  useEffect(() => {
    if (canvas.current === null) {
      return;
    }

    try {
      driver.current = new ReplaySceneDriver(canvas.current, world, label.current);
    } catch (error) {
      console.error("The 3D replay could not start", error);
      setIsUnavailable(true);
    }

    return () => {
      driver.current?.dispose();
      driver.current = null;
    };
  }, [world]);

  // biome-ignore lint/correctness/useExhaustiveDependencies: a new world has a new driver, which needs its size again
  useEffect(() => {
    driver.current?.resize(width, height);
  }, [width, height, world]);

  // biome-ignore lint/correctness/useExhaustiveDependencies: a new world has a new driver, which has drawn nothing yet
  useEffect(() => {
    driver.current?.show(at, angle);
  }, [at, angle, world]);

  useEffect(() => {
    if (camera === null) {
      return;
    }

    const from = latestAngle.current;
    const to = CAMERA_ANGLES[camera];
    const turn = shortestTurn(from.azimuth, to.azimuth);

    if (prefersReducedMotion() || from === to) {
      setAngle(to);
      return;
    }

    const started = performance.now();
    let frame = requestAnimationFrame(function move(now) {
      const progress = cubicInOut((now - started) / CAMERA_MOVE_MS);
      setAngle(
        progress >= 1
          ? to
          : {
              azimuth: from.azimuth + turn * progress,
              elevation: lerp(from.elevation, to.elevation, progress),
              reach: lerp(from.reach, to.reach, progress),
            },
      );
      if (progress < 1) frame = requestAnimationFrame(move);
    });

    return () => cancelAnimationFrame(frame);
  }, [camera]);

  const press = (event: PointerEvent<HTMLDivElement>) => {
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = { pointerId: event.pointerId, x: event.clientX, y: event.clientY, angle };
  };

  const turn = (event: PointerEvent<HTMLDivElement>) => {
    const from = drag.current;

    if (from === null || from.pointerId !== event.pointerId) {
      return;
    }

    onTurn();
    setAngle({
      ...from.angle,
      azimuth: from.angle.azimuth - (event.clientX - from.x) * DEGREES_PER_PIXEL,
      elevation: Math.min(
        HIGHEST_ELEVATION,
        Math.max(LOWEST_ELEVATION, from.angle.elevation + (event.clientY - from.y) * DEGREES_PER_PIXEL),
      ),
    });
  };

  const release = () => {
    drag.current = null;
  };

  if (isUnavailable) {
    return (
      <div className="flex h-full items-center justify-center bg-gray-100 px-6 text-center text-sm text-gray-600 dark:bg-gray-800 dark:text-gray-300">
        This browser can't draw the 3D replay. The charts below show the same recording.
      </div>
    );
  }

  return (
    <div
      ref={ref}
      onPointerDown={press}
      onPointerMove={turn}
      onPointerUp={release}
      onPointerCancel={release}
      className="relative h-full cursor-grab touch-pan-y select-none overflow-hidden active:cursor-grabbing"
    >
      <canvas ref={canvas} role="img" aria-label="The aircraft over the runway" className="block size-full" />
      <span
        ref={label}
        aria-hidden={true}
        className="pointer-events-none absolute left-0 top-0 opacity-0 transition-opacity duration-150"
      >
        <span className="absolute left-3 top-3 whitespace-nowrap rounded-md bg-white/90 px-1.5 py-0.5 text-xs font-semibold text-gray-900 dark:bg-gray-900/90 dark:text-gray-100">
          {keyLabel}
        </span>
      </span>
    </div>
  );
}
