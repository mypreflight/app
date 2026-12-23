import {
  translateBuildingType,
  translateConstructionType,
  translateGroundSection,
  translateHoldingPointType,
  translateNavaidType,
} from "~/features/ground-detail/i18n";
import {
  formatMetres,
  lineLengthInMetres,
} from "~/features/ground-detail/model/calculation/groundGeometry.calculation";
import {
  type CorrectableGroundDetail,
  type GroundCorrection,
  GroundCorrectionStatus,
  type GroundDetail,
  type GroundPosition,
  GroundSection,
  type GroundTaxiway,
} from "~/features/ground-detail/model/groundDetail.model";
import { type GroundItem, GroundShape } from "~/features/ground-detail/model/groundItem.model";

type Drawn = Pick<GroundItem, "id" | "shape" | "label" | "detail"> & { imported: GroundPosition[][] };

const SHAPES: Record<GroundSection, GroundShape> = {
  [GroundSection.Taxiways]: GroundShape.Line,
  [GroundSection.HoldingPoints]: GroundShape.Point,
  [GroundSection.StandLines]: GroundShape.Line,
  [GroundSection.Aprons]: GroundShape.Area,
  [GroundSection.Buildings]: GroundShape.Area,
  [GroundSection.JetBridges]: GroundShape.Line,
  [GroundSection.ControlTowers]: GroundShape.Point,
  [GroundSection.ApproachLights]: GroundShape.Point,
  [GroundSection.Papis]: GroundShape.Point,
  [GroundSection.Windsocks]: GroundShape.Point,
  [GroundSection.Stopways]: GroundShape.Line,
  [GroundSection.Navaids]: GroundShape.Point,
  [GroundSection.Construction]: GroundShape.Line,
};

const byLabel = new Intl.Collator("en", { numeric: true });

function joinFacts(facts: (string | null)[]): string {
  return facts.filter((fact) => fact !== null).join(", ");
}

function taxiwayDetail({ inUse, oneWay, maxWingspan, path }: GroundTaxiway): string {
  return joinFacts([
    formatMetres(lineLengthInMetres(path)),
    inUse ? null : "disused",
    oneWay ? "one way" : null,
    maxWingspan === null ? null : `wingspan up to ${maxWingspan} m`,
  ]);
}

function drawnElements(detail: GroundDetail, section: GroundSection): Drawn[] {
  const shape = SHAPES[section];

  switch (section) {
    case GroundSection.Taxiways:
      return detail.taxiways.map((taxiway) => ({
        id: taxiway.id,
        shape,
        label: taxiway.name === null ? "Unnamed taxiway" : `Taxiway ${taxiway.name}`,
        detail: taxiwayDetail(taxiway),
        imported: [taxiway.path],
      }));
    case GroundSection.HoldingPoints:
      return detail.holdingPoints.map(({ id, name, taxiway, type, position }) => ({
        id,
        shape,
        label: name ?? (taxiway === null ? "Unnamed holding point" : `Holding point on ${taxiway}`),
        detail: translateHoldingPointType(type),
        imported: [[position]],
      }));
    case GroundSection.StandLines:
      return detail.standLines.map(({ id, name, path }) => ({
        id,
        shape,
        label: name === null ? "Unnamed stand line" : `Stand ${name}`,
        detail: formatMetres(lineLengthInMetres(path)),
        imported: [path],
      }));
    case GroundSection.Aprons:
      return detail.aprons.map(({ id, name, isDeicingPad, outlines }) => ({
        id,
        shape,
        label: name ?? "Unnamed apron",
        detail: isDeicingPad ? "De-icing pad" : "Apron",
        imported: outlines,
      }));
    case GroundSection.Buildings:
      return detail.buildings.map(({ id, name, type, outlines }) => ({
        id,
        shape,
        label: name ?? "Unnamed building",
        detail: translateBuildingType(type),
        imported: outlines,
      }));
    case GroundSection.JetBridges:
      return detail.jetBridges.map(({ id, isMovable, path }) => ({
        id,
        shape,
        label: "Jet bridge",
        detail: joinFacts([formatMetres(lineLengthInMetres(path)), isMovable ? null : "fixed part"]),
        imported: [path],
      }));
    case GroundSection.ControlTowers:
      return detail.controlTowers.map(({ id, name, position }) => ({
        id,
        shape,
        label: name ?? "Control tower",
        detail: null,
        imported: [[position]],
      }));
    case GroundSection.ApproachLights:
      return detail.approachLights.map(({ id, color, position }) => ({
        id,
        shape,
        label: "Approach light",
        detail: color === "red" ? "Red" : "White",
        imported: [[position]],
      }));
    case GroundSection.Papis:
      return detail.papis.map(({ id, runway, position }) => ({
        id,
        shape,
        label: `Runway ${runway}`,
        detail: "PAPI",
        imported: [[position]],
      }));
    case GroundSection.Windsocks:
      return detail.windsocks.map(({ id, position }) => ({
        id,
        shape,
        label: "Windsock",
        detail: null,
        imported: [[position]],
      }));
    case GroundSection.Stopways:
      return detail.stopways.map(({ id, runway, width, path }) => ({
        id,
        shape,
        label: runway === null ? "Unnamed stopway" : `Runway ${runway}`,
        detail: joinFacts([
          `${formatMetres(lineLengthInMetres(path))} long`,
          width === null ? null : `${width} m wide`,
        ]),
        imported: [path],
      }));
    case GroundSection.Navaids:
      return detail.navaids.map(({ id, type, name, code, frequency, runway, position }) => ({
        id,
        shape,
        label: name ?? code ?? (runway === null ? translateNavaidType(type) : `Runway ${runway}`),
        detail: joinFacts([translateNavaidType(type), frequency]),
        imported: [[position]],
      }));
    case GroundSection.Construction:
      return detail.construction.map(({ id, type, name, paths }) => ({
        id,
        shape: type === "taxiway" ? GroundShape.Line : GroundShape.Area,
        label: name ?? translateConstructionType(type),
        detail: translateConstructionType(type),
        imported: paths,
      }));
  }
}

function groundItemKey(section: GroundSection, elementId: string): string {
  return `${section}:${elementId}`;
}

function toGoneItem(correction: GroundCorrection): GroundItem {
  return {
    key: groundItemKey(correction.section, correction.elementId),
    section: correction.section,
    id: correction.elementId,
    shape: SHAPES[correction.section],
    label: correction.elementId,
    detail: translateGroundSection(correction.section),
    imported: null,
    lines: correction.lines,
    correction,
  };
}

export function toGroundItems({ imported, corrections }: CorrectableGroundDetail): GroundItem[] {
  const corrected = new Map(corrections.map((entry) => [groundItemKey(entry.section, entry.elementId), entry]));

  const items = Object.values(GroundSection).flatMap((section) =>
    drawnElements(imported, section)
      .map((element): GroundItem => {
        const key = groundItemKey(section, element.id);
        const correction = corrected.get(key) ?? null;

        return { ...element, key, section, correction, lines: correction?.lines ?? element.imported };
      })
      .sort((a, b) => byLabel.compare(a.label, b.label)),
  );

  return [...items, ...corrections.filter(({ status }) => status === GroundCorrectionStatus.Gone).map(toGoneItem)];
}
