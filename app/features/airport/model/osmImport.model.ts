export enum OsmImportState {
  Importing = "importing",
  Retrying = "retrying",
  Failed = "failed",
  Settled = "settled",
}

export const OSM_IMPORT_WATCH_INTERVAL_MS = 10_000;
