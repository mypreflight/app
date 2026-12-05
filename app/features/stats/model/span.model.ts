export type SpanKind = "week" | "month" | "year" | "custom";

export type Span = {
  kind: SpanKind;
  from: Date;
  to: Date;
  prevFrom: Date;
  prevTo: Date;
  label: string;
  prevLabel: string;
  inProgress: boolean;
};
