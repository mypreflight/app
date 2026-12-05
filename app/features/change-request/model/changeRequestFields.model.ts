export type FieldValueFormat =
  | "text"
  | "prose"
  | "code"
  | "codes"
  | "number"
  | "time"
  | "country"
  | "point"
  | "polygon";

export type ChangeRequestFieldSpec = {
  label: string;
  format: FieldValueFormat;
  unit?: string;
  translate?: (value: string) => string;
  isReference?: boolean;
};
