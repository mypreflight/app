import { placeInFrame } from "~/features/debrief/model/calculation/runwayFrame.calculation";
import type {
  FramePosition,
  GroundLane,
  GroundPlot,
  RunwayFrame,
  RunwayGround,
  TaxiwayExit,
  TracePoint,
} from "~/features/debrief/model/debrief.model";
import type { GroundApron, GroundDetail, GroundPosition } from "~/features/ground-detail/model/groundDetail.model";

const REACH_M = 1500;
const BEYOND_END_M = 700;
const SAME_EXIT_M = 300;
const NEAR_TAXIWAY_M = 40;
const LEAVING_MS = 15_000;

type PlotArea = Pick<GroundApron, "id" | "outlines">;

const NO_GROUND: RunwayGround = { taxiways: [], aprons: [], buildings: [], exits: [] };

function placed(frame: RunwayFrame, [longitude, latitude]: GroundPosition): FramePosition {
  return placeInFrame(frame, { latitude, longitude });
}

function isBeside({ pavementStart, pavementEnd }: RunwayFrame, positions: FramePosition[]): boolean {
  return positions.some(
    ({ along, right }) =>
      along > pavementStart - BEYOND_END_M && along < pavementEnd + BEYOND_END_M && Math.abs(right) < REACH_M,
  );
}

function plots(frame: RunwayFrame, areas: PlotArea[]): GroundPlot[] {
  return areas
    .map(({ id, outlines }) => ({ id, outlines: outlines.map((ring) => ring.map((at) => placed(frame, at))) }))
    .filter(({ outlines }) => isBeside(frame, outlines.flat()));
}

function edgeCrossings({ id, name, path }: GroundLane, { width, pavementStart, pavementEnd }: RunwayFrame) {
  return ([1, -1] as const).flatMap((side) =>
    path.slice(1).flatMap((to, index): TaxiwayExit[] => {
      const from = path[index];
      const [before, after] = [from.right * side - width / 2, to.right * side - width / 2];

      if (name === null || before > 0 === after > 0) {
        return [];
      }

      const along = from.along + ((to.along - from.along) * before) / (before - after);

      return along < pavementStart || along > pavementEnd ? [] : [{ key: `${id}-${side}-${index}`, name, along, side }];
    }),
  );
}

function runwayExits(taxiways: GroundLane[], frame: RunwayFrame): TaxiwayExit[] {
  return taxiways
    .flatMap((taxiway) => edgeCrossings(taxiway, frame))
    .sort((a, b) => a.along - b.along)
    .filter(
      (exit, index, all) =>
        !all
          .slice(0, index)
          .some(
            ({ name, side, along }) => name === exit.name && side === exit.side && exit.along - along < SAME_EXIT_M,
          ),
    );
}

export function groundBeside(detail: GroundDetail, frame: RunwayFrame): RunwayGround {
  if (frame.runway === null) {
    return NO_GROUND;
  }

  const taxiways = detail.taxiways
    .filter(({ inUse }) => inUse)
    .map(({ id, name, path }) => ({ id, name, path: path.map((at) => placed(frame, at)) }))
    .filter(({ path }) => isBeside(frame, path));

  return {
    taxiways,
    aprons: plots(frame, detail.aprons),
    buildings: plots(frame, detail.buildings),
    exits: runwayExits(taxiways, frame),
  };
}

function distanceToSegment(at: FramePosition, from: FramePosition, to: FramePosition): number {
  const [along, right] = [to.along - from.along, to.right - from.right];
  const length = along * along + right * right;
  const share =
    length === 0
      ? 0
      : Math.min(1, Math.max(0, ((at.along - from.along) * along + (at.right - from.right) * right) / length));

  return Math.hypot(at.along - from.along - share * along, at.right - from.right - share * right);
}

function distanceToLanes(at: FramePosition, lanes: GroundLane[]): number {
  return Math.min(
    ...lanes.flatMap(({ path }) => path.slice(1).map((to, index) => distanceToSegment(at, path[index], to))),
  );
}

export function exitTaxiway(
  { taxiways, exits }: RunwayGround,
  rollout: TracePoint[],
  exit: TracePoint,
  { width }: RunwayFrame,
): TaxiwayExit | null {
  const side = exit.right < 0 ? -1 : 1;
  const leaving = rollout.filter(({ at, right }) => Math.abs(at - exit.at) < LEAVING_MS && right * side > width / 4);
  const ranked = exits
    .filter((candidate) => candidate.side === side && Math.abs(candidate.along - exit.along) < SAME_EXIT_M)
    .map((candidate) => {
      const lanes = taxiways.filter(({ name }) => name === candidate.name);

      return {
        candidate,
        distance: leaving.reduce((sum, point) => sum + distanceToLanes(point, lanes), 0) / leaving.length,
      };
    })
    .filter(({ distance }) => distance < NEAR_TAXIWAY_M)
    .sort((a, b) => a.distance - b.distance);

  return ranked[0]?.candidate ?? null;
}

export function onExit(
  exit: TaxiwayExit,
  { taxiways }: Pick<RunwayGround, "taxiways">,
  { width }: RunwayFrame,
  beyondEdge: number,
): FramePosition {
  const wanted = width / 2 + beyondEdge;
  const crossings = taxiways
    .filter(({ name }) => name === exit.name)
    .flatMap(({ path }) =>
      path.slice(1).flatMap((to, index): FramePosition[] => {
        const from = path[index];
        const [before, after] = [from.right * exit.side - wanted, to.right * exit.side - wanted];

        return before > 0 === after > 0
          ? []
          : [
              {
                along: from.along + ((to.along - from.along) * before) / (before - after),
                right: wanted * exit.side,
              },
            ];
      }),
    )
    .filter(({ along }) => Math.abs(along - exit.along) < SAME_EXIT_M)
    .sort((a, b) => Math.abs(a.along - exit.along) - Math.abs(b.along - exit.along));

  return crossings[0] ?? { along: exit.along, right: wanted * exit.side };
}
