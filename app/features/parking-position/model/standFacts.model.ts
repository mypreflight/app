export type StandFact = {
  text: string;
  available: boolean;
};

export type StandFactGroup = {
  label: string;
  facts: StandFact[];
};
