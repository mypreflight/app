export type StandFact = {
  text: string;
  available: boolean;
};

export type StandFactGroup = {
  label: string;
  facts: StandFact[];
};

export type StandSummaryFact = {
  label: string;
  value: string;
};

export type StandSummary = {
  facts: StandSummaryFact[];
  services: string[];
};
