import type {
  ColdChainRisk,
  HazardClass,
  ShipmentStatus,
  SpecialHandlingCode,
  TransferRole,
} from "~/features/cargo-manifest/model/cargoManifest.model";

export type LedgerFilters = {
  handlingCode: SpecialHandlingCode | "";
  hazardClass: HazardClass | "";
  transferRole: TransferRole | "";
  status: ShipmentStatus | "";
  coldChainRisk: ColdChainRisk | "";
};

export const NO_FILTERS: LedgerFilters = {
  handlingCode: "",
  hazardClass: "",
  transferRole: "",
  status: "",
  coldChainRisk: "",
};
