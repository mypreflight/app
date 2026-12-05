import { diversionReasonOptions, diversionSeverityOptions } from "~/features/diversion/form";
import type { DiversionReason, DiversionSeverity } from "~/features/diversion/model/diversion.model";
import { buildEnumLookup } from "~/shared/lib/buildEnumLookup";

export const diversionSeverityLabel = buildEnumLookup<DiversionSeverity>(diversionSeverityOptions);
export const diversionReasonLabel = buildEnumLookup<DiversionReason>(diversionReasonOptions);
