export enum HoldDeckName {
  Main = "main",
  Lower = "lower",
}

export enum CompartmentName {
  Forward = "forward",
  Aft = "aft",
  Bulk = "bulk",
  Main = "main",
}

export enum CompartmentLoading {
  Uld = "uld",
  Loose = "loose",
}

export enum DoorSide {
  Left = "left",
  Right = "right",
  Nose = "nose",
  None = "none",
}

export enum PositionSide {
  Left = "L",
  Right = "R",
  Full = "full",
}

export enum UldBase {
  K = "K",
  A = "A",
  M = "M",
}

export enum UldContour {
  E = "E",
  H = "H",
  N = "N",
  G = "G",
  C = "C",
  P = "P",
  A = "A",
}

export enum UldType {
  Ake = "AKE",
  Akh = "AKH",
  Rkn = "RKN",
  Pmc = "PMC",
  Pag = "PAG",
  Ama = "AMA",
  Rap = "RAP",
}

export type LoadingPosition = {
  deck: HoldDeckName;
  compartment: number;
  row: number;
  side: PositionSide;
};

export type HoldPosition = LoadingPosition & {
  acceptedBases: UldBase[];
  acceptedContours: UldContour[];
  maxWeightKg: number;
};

export type HoldCompartment = {
  number: number;
  name: CompartmentName;
  loading: CompartmentLoading;
  maxWeightKg: number;
  volumeM3: number;
  heated: boolean;
  ventilated: boolean;
  doorSide: DoorSide;
  positions: HoldPosition[];
};

export type HoldDeck = {
  deck: HoldDeckName;
  compartments: HoldCompartment[];
};

export type HoldVariant = {
  id: string;
  isDefault: boolean;
  decks: HoldDeck[];
};

export type AircraftHoldLayout = {
  type: string;
  variants: HoldVariant[];
};
