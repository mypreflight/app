export type Reconciliation = {
  contentsKg: number;
  tareKg: number;
  unitTotalKg: number;
  reportedKg: number;
  unitDiscrepancyKg: number;
  baggageInUnitsKg: number;
  reportedBaggageKg: number;
  baggageDiscrepancyKg: number;
  hasBaggageUnits: boolean;
  compartmentTotalKg: number;
  compartmentAccountedKg: number;
  compartmentDiscrepancyKg: number;
  hasCompartments: boolean;
  reconciles: boolean;
};
