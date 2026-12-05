import {
  changeRequestFieldSpec,
  orderChangedFields,
} from "~/features/change-request/model/calculation/changeRequestFields.calculation";
import type { ChangeRequestResource } from "~/features/change-request/model/changeRequest.model";

export function summarizeChangedFields(resource: ChangeRequestResource, fields: string[]): string {
  return orderChangedFields(resource, fields)
    .map((field, index) => {
      const label = changeRequestFieldSpec(resource, field).label;
      return index === 0 || label === label.toUpperCase() ? label : label.toLowerCase();
    })
    .join(", ");
}
