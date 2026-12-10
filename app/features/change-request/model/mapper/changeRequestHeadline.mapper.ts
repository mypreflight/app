import { type ChangeRequest, ChangeRequestResource } from "~/features/change-request/model/changeRequest.model";
import type { ChangeRequestHeadline } from "~/features/change-request/model/changeRequestHeadline.model";
import { toHuman } from "~/i18n/translate";

export function changeRequestHeadline(request: ChangeRequest): ChangeRequestHeadline {
  const noun = toHuman.changeRequest.resource(request.resource);
  const isAirport = request.resource === ChangeRequestResource.Airport;

  return {
    noun,
    label: request.target?.label ?? null,
    isCode: !isAirport,
  };
}

export function proposerOf(request: ChangeRequest): string {
  return request.requestedBy?.name ?? "GSX";
}

export function describeChangeRequestTarget(request: ChangeRequest): string {
  const { noun, label } = changeRequestHeadline(request);

  if (request.target === null || label === null) {
    return `Deleted ${noun.toLowerCase()}`;
  }
  if (request.resource === ChangeRequestResource.Airport) {
    return label;
  }
  return `${noun} ${label} at ${request.target.airport.iataCode}`;
}
