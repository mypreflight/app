import {
  type BuildingType,
  type ConstructionType,
  GroundSection,
  type HoldingPointType,
  type NavaidType,
} from "~/features/ground-detail/model/groundDetail.model";

export function translateGroundSection(section: GroundSection): string {
  switch (section) {
    case GroundSection.Taxiways:
      return "Taxiways";
    case GroundSection.HoldingPoints:
      return "Holding points";
    case GroundSection.StandLines:
      return "Stand lines";
    case GroundSection.Aprons:
      return "Aprons";
    case GroundSection.Buildings:
      return "Buildings";
    case GroundSection.JetBridges:
      return "Jet bridges";
    case GroundSection.ControlTowers:
      return "Control towers";
    case GroundSection.ApproachLights:
      return "Approach lights";
    case GroundSection.Papis:
      return "PAPIs";
    case GroundSection.Windsocks:
      return "Windsocks";
    case GroundSection.Stopways:
      return "Stopways";
    case GroundSection.Navaids:
      return "Navaids";
    case GroundSection.Construction:
      return "Construction";
  }
}

export function translateHoldingPointType(type: HoldingPointType): string {
  switch (type) {
    case "runway":
      return "Runway holding point";
    case "ils":
      return "ILS holding point";
    case "intermediate":
      return "Intermediate holding point";
  }
}

export function translateBuildingType(type: BuildingType): string {
  switch (type) {
    case "hangar":
      return "Hangar";
    case "cargo":
      return "Cargo building";
    case "fire-station":
      return "Fire station";
    case "terminal":
      return "Terminal building";
    case "other":
      return "Building";
  }
}

export function translateNavaidType(type: NavaidType): string {
  switch (type) {
    case "localizer":
      return "Localizer";
    case "glideslope":
      return "Glideslope";
    case "vor":
      return "VOR";
    case "vor-dme":
      return "VOR/DME";
    case "vortac":
      return "VORTAC";
  }
}

export function translateConstructionType(type: ConstructionType): string {
  switch (type) {
    case "area":
      return "Construction site";
    case "building":
      return "Building under construction";
    case "taxiway":
      return "Taxiway under construction";
  }
}
