import type { FeatureCollection } from "geojson";
import type { FirNames } from "~/features/airspace/model/firNames.model";
import { dataUrl } from "~/features/airspace/model/mapper/firData.mapper";

const POLAR_DATA_PATH = "airspace/fir-boundaries-polar.geojson";

let pendingPolarLines: Promise<FeatureCollection | null> | null = null;

async function fetchPolarLines(): Promise<FeatureCollection | null> {
  try {
    const response = await fetch(dataUrl(POLAR_DATA_PATH));

    if (!response.ok) {
      throw new Error(`${POLAR_DATA_PATH} answered ${response.status}`);
    }

    return await response.json();
  } catch (error) {
    console.error("Cannot load the FIR boundaries beyond 85°", error);

    return null;
  }
}

export function loadFirPolarLines(): Promise<FeatureCollection | null> {
  pendingPolarLines ??= fetchPolarLines();

  return pendingPolarLines;
}

const NAMES_DATA_PATH = "airspace/fir-names.json";

let pendingNames: Promise<FirNames> | null = null;

async function fetchFirNames(): Promise<FirNames> {
  try {
    const response = await fetch(dataUrl(NAMES_DATA_PATH));

    if (!response.ok) {
      throw new Error(`${NAMES_DATA_PATH} answered ${response.status}`);
    }

    return await response.json();
  } catch (error) {
    console.error("Cannot load the FIR names", error);
    pendingNames = null;

    return {};
  }
}

export function loadFirNames(): Promise<FirNames> {
  pendingNames ??= fetchFirNames();

  return pendingNames;
}
