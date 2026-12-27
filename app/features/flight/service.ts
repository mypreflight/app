import { latestLoadsheets } from "~/features/flight/model/calculation/loadsheets.calculation";
import type { FlightCancellation } from "~/features/flight/model/cancellation.model";
import {
  type CrewMember,
  type FilledSchedule,
  Flight,
  type FlightEvent,
  type FlightListOrder,
  type FlightListSort,
  type FlightManifest,
  type FlightOfp,
  type FlightPathElement,
  type FlightPhase,
  type FlightServiceType,
  type Loadsheet,
  type Loadsheets,
  type PassengerStatus,
  type Schedule,
  type Tracking,
} from "~/features/flight/model/flight.model";
import type { ApiHistoryFlight } from "~/features/flight/model/flightHistory.model";
import type { FlightPage } from "~/features/flight/model/flightListQuery.model";
import type { FlightPlanRevisions } from "~/features/flight/model/flightPlanRevision.model";
import { parseFlightCancellation } from "~/features/flight/model/mapper/cancellation.mapper";
import { parseFlightPlanRevisions } from "~/features/flight/model/mapper/flightPlanRevision.mapper";
import { parseFlightLoadsheet } from "~/features/flight/model/mapper/loadsheets.mapper";
import type {
  ApiFlightCancellationResponse,
  ApiFlightLoadsheetResponse,
  ApiFlightPlanRevisionsResponse,
  ApiFlightResponse,
  CancelFlightRequest,
  CloseFlightRequest,
  CreateFlightRequest,
  ReportFixFuelRequest,
} from "~/features/flight/request";
import type { EtopsBriefing, FixFuelReading, PlannedRoute } from "~/features/route/model/route.model";
import { AbstractApiService, AbstractAuthorizedApiService } from "~/shared/api/api.service";

type FlightListFilters = {
  phase?: FlightPhase;
  page?: number;
  limit?: number;
  sort?: FlightListSort;
  order?: FlightListOrder;
  captain?: "me";
};

function loadsheetUrl(id: string): string {
  return `/api/v1/flight/${id}/loadsheet`;
}

const MOST_PER_PAGE = 100;

export class FlightService extends AbstractAuthorizedApiService {
  async fetchAllFlights({ phase = undefined, page = 1, limit = 100, sort, order, captain }: FlightListFilters = {}) {
    const params = new URLSearchParams({
      page: page.toString(),
      limit: limit.toString(),
      ...(phase !== undefined && { phase }),
      ...(sort !== undefined && { sort }),
      ...(order !== undefined && { order }),
      ...(captain !== undefined && { captain }),
    });

    const url = `/api/v1/flight?${params.toString()}`;

    const { data, headers } = await this.requestWithAuthAndHeaders<ApiFlightResponse[]>(url);

    const totalCount = Number.parseInt(headers.get("X-Total-Count") ?? "0", 10);

    return {
      flights: data.map((flight) => new Flight(flight)),
      totalCount,
    };
  }

  async fetchFlightPage(params: URLSearchParams): Promise<FlightPage> {
    const { data, headers } = await this.requestWithAuthAndHeaders<ApiFlightResponse[]>(
      `/api/v2/flight?${params.toString()}`,
    );

    return {
      flights: data.map((flight) => new Flight(flight)),
      totalCount: Number.parseInt(headers.get("X-Total-Count") ?? "0", 10),
    };
  }

  async fetchFlownBy(aircraftId: string): Promise<Flight[]> {
    const flights: Flight[] = [];
    let page = 1;
    let total: number;

    do {
      const params = new URLSearchParams({ aircraft: aircraftId, page: String(page), limit: String(MOST_PER_PAGE) });
      const loaded = await this.fetchFlightPage(params);
      flights.push(...loaded.flights);
      total = loaded.totalCount;
      page += 1;
    } while ((page - 1) * MOST_PER_PAGE < total);

    return flights;
  }

  // Every closed flight the signed-in pilot captained, latest off-block first, with its path outlined
  async fetchMyHistory(): Promise<ApiHistoryFlight[]> {
    return this.fetchWithAuth<ApiHistoryFlight[]>("/api/v1/user/me/flight-history");
  }

  async fetchById(id: string) {
    const response = await this.fetchWithAuth<ApiFlightResponse>(`/api/v1/flight/${id}`);

    return new Flight(response);
  }

  async fetchLoadsheets(id: string): Promise<Loadsheets> {
    const response = await this.fetchWithAuth<ApiFlightLoadsheetResponse[]>(loadsheetUrl(id));

    return latestLoadsheets(response.map(parseFlightLoadsheet));
  }

  async createNew(flight: CreateFlightRequest): Promise<Flight> {
    const response = await this.fetchWithAuth<ApiFlightResponse>("/api/v1/flight", {
      body: JSON.stringify(flight),
      method: "POST",
    });

    return new Flight(response);
  }

  async fetchOfpByFlightId(id: string): Promise<FlightOfp> {
    return this.fetchWithAuth<FlightOfp>(`/api/v1/flight/${id}/ofp`);
  }

  async fetchRouteByFlightId(id: string): Promise<PlannedRoute> {
    return this.fetchWithAuth<PlannedRoute>(`/api/v1/flight/${id}/route`);
  }

  async fetchEtopsBriefingByFlightId(id: string): Promise<EtopsBriefing> {
    return this.fetchWithAuth<EtopsBriefing>(`/api/v1/flight/${id}/etops-briefing`);
  }

  async reportFixFuel(id: string, ordinal: number, reading: FixFuelReading): Promise<PlannedRoute> {
    const body: ReportFixFuelRequest = {
      actualOnBoard: reading.actualOnBoard,
      reportedAt: reading.reportedAt.toISOString(),
    };

    return this.fetchWithAuth<PlannedRoute>(`/api/v1/flight/${id}/route/fix/${ordinal}/fuel-report`, {
      body: JSON.stringify(body),
      method: "PUT",
    });
  }

  async fetchManifestByFlightId(id: string, status?: PassengerStatus): Promise<FlightManifest> {
    const query = status === undefined ? "" : `?status=${status}`;
    return this.fetchWithAuth<FlightManifest>(`/api/v1/flight/${id}/manifest${query}`);
  }

  async fetchCrewByFlightId(id: string): Promise<CrewMember[]> {
    return this.fetchWithAuth<CrewMember[]>(`/api/v1/flight/${id}/crew`);
  }

  async fetchEventsByFlightId(id: string): Promise<FlightEvent[]> {
    const events = await this.fetchWithAuth<FlightEvent[]>(`/api/v1/flight/${id}/events`);

    const eventsWithTypesAdjusted = events.map((event) => ({
      ...event,
      createdAt: new Date(event.createdAt),
    }));

    return eventsWithTypesAdjusted.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  }

  async fetchFlightPath(id: string): Promise<FlightPathElement[]> {
    return this.fetchWithAuth<FlightPathElement[]>(`/api/v1/flight/${id}/path`);
  }

  async updateScheduledTimesheet(id: string, timesheet: Schedule): Promise<void> {
    return this.fetchWithAuth<void>(`/api/v1/flight/${id}/timesheet/scheduled`, {
      body: JSON.stringify(timesheet),
      method: "PATCH",
    });
  }

  async updatePredictedTimesheet(id: string, times: Partial<FilledSchedule>): Promise<void> {
    return this.fetchWithAuth<void>(`/api/v1/flight/${id}/timesheet/predicted`, {
      body: JSON.stringify(times),
      method: "PATCH",
    });
  }

  async updatePreliminaryLoadsheet(id: string, loadsheet: Loadsheet): Promise<void> {
    return this.fetchWithAuth<void>(`/api/v1/flight/${id}/loadsheet/preliminary`, {
      body: JSON.stringify(loadsheet),
      method: "PATCH",
    });
  }

  async regeneratePreliminaryLoadsheet(id: string): Promise<void> {
    return this.fetchWithAuth<void>(`/api/v1/flight/${id}/loadsheet/preliminary/regenerate`, {
      method: "POST",
    });
  }

  async markAsReady(id: string, captainId: string): Promise<void> {
    return this.fetchWithAuth<void>(`/api/v1/flight/${id}/mark-as-ready`, {
      body: JSON.stringify({ captainId }),
      method: "POST",
    });
  }

  async assignCaptain(id: string, captainId: string): Promise<void> {
    await this.fetchWithAuth<ApiFlightResponse>(`/api/v1/flight/${id}/captain`, {
      body: JSON.stringify({ captainId }),
      method: "PUT",
    });
  }

  async checkIn(id: string, timesheet: FilledSchedule): Promise<void> {
    return this.fetchWithAuth<void>(`/api/v1/flight/${id}/check-in`, {
      body: JSON.stringify(timesheet),
      method: "POST",
    });
  }

  async startBoarding(id: string): Promise<void> {
    return this.fetchWithAuth<void>(`/api/v1/flight/${id}/start-boarding`, {
      method: "POST",
    });
  }

  async finishBoarding(id: string, loadsheet: Loadsheet | null): Promise<void> {
    return this.fetchWithAuth<void>(`/api/v1/flight/${id}/finish-boarding`, {
      ...(loadsheet !== null && { body: JSON.stringify(loadsheet) }),
      method: "POST",
    });
  }

  async reportOffBlock(id: string): Promise<void> {
    return this.fetchWithAuth<void>(`/api/v1/flight/${id}/report-off-block`, {
      method: "POST",
    });
  }

  async reportTakeoff(id: string): Promise<void> {
    return this.fetchWithAuth<void>(`/api/v1/flight/${id}/report-takeoff`, {
      method: "POST",
    });
  }

  async reportArrival(id: string): Promise<void> {
    return this.fetchWithAuth<void>(`/api/v1/flight/${id}/report-arrival`, {
      method: "POST",
    });
  }

  async reportOnBlock(id: string): Promise<void> {
    return this.fetchWithAuth<void>(`/api/v1/flight/${id}/report-on-block`, {
      method: "POST",
    });
  }

  async startOffboarding(id: string): Promise<void> {
    return this.fetchWithAuth<void>(`/api/v1/flight/${id}/start-offboarding`, {
      method: "POST",
    });
  }

  async finishOffboarding(id: string): Promise<void> {
    return this.fetchWithAuth<void>(`/api/v1/flight/${id}/finish-offboarding`, {
      method: "POST",
    });
  }

  async close(id: string, actualFuelBurned: number): Promise<void> {
    const body: CloseFlightRequest = { actualFuelBurned: Math.round(actualFuelBurned * 1000) / 1000 };
    return this.fetchWithAuth<void>(`/api/v1/flight/${id}/close`, {
      body: JSON.stringify(body),
      method: "POST",
    });
  }

  async cancel(id: string, body: CancelFlightRequest): Promise<void> {
    return this.fetchWithAuth<void>(`/api/v1/flight/${id}/cancel`, {
      body: JSON.stringify(body),
      method: "POST",
    });
  }

  async fetchFlightPlanRevisions(id: string): Promise<FlightPlanRevisions> {
    const response = await this.fetchWithAuth<ApiFlightPlanRevisionsResponse>(
      `/api/v1/flight/${id}/flight-plan/revisions`,
    );

    return parseFlightPlanRevisions(response);
  }

  async acceptFlightPlanRevision(id: string, revisionId: string): Promise<void> {
    return this.fetchWithAuth<void>(`/api/v1/flight/${id}/flight-plan/revisions/${revisionId}/accept`, {
      method: "POST",
    });
  }

  async rejectFlightPlanRevision(id: string, revisionId: string): Promise<void> {
    return this.fetchWithAuth<void>(`/api/v1/flight/${id}/flight-plan/revisions/${revisionId}/reject`, {
      method: "POST",
    });
  }

  async fetchCancellation(id: string): Promise<FlightCancellation> {
    const response = await this.fetchWithAuth<ApiFlightCancellationResponse>(`/api/v1/flight/${id}/cancellation`);

    return parseFlightCancellation(response);
  }

  async remove(id: string): Promise<void> {
    return this.fetchWithAuth<void>(`/api/v1/flight/${id}`, {
      method: "DELETE",
    });
  }

  async importFlightFromSimbrief(acceptAboveSeatCapacity = false): Promise<Flight> {
    const response = await this.fetchWithAuth<ApiFlightResponse>("/api/v1/flight/create-with-simbrief", {
      method: "POST",
      ...(acceptAboveSeatCapacity && { body: JSON.stringify({ acceptAboveSeatCapacity }) }),
    });

    return new Flight(response);
  }

  async updateTracking(id: string, tracking: Tracking): Promise<void> {
    return this.fetchWithAuth<void>(`/api/v1/flight/${id}/tracking`, {
      body: JSON.stringify({ tracking }),
      method: "PATCH",
    });
  }

  async updateServiceType(id: string, serviceType: FlightServiceType): Promise<void> {
    return this.fetchWithAuth<void>(`/api/v1/flight/${id}`, {
      body: JSON.stringify({ serviceType }),
      method: "PATCH",
    });
  }

  async assignDepartureParkingPosition(id: string, departureParkingPositionId: string): Promise<void> {
    return this.fetchWithAuth<void>(`/api/v1/flight/${id}/departure-parking-position`, {
      body: JSON.stringify({ departureParkingPositionId }),
      method: "PATCH",
    });
  }

  async assignDepartureRunway(id: string, departureRunwayId: string): Promise<void> {
    return this.fetchWithAuth<void>(`/api/v1/flight/${id}/departure-runway`, {
      body: JSON.stringify({ departureRunwayId }),
      method: "PATCH",
    });
  }

  async assignArrivalParkingPosition(id: string, arrivalParkingPositionId: string): Promise<void> {
    return this.fetchWithAuth<void>(`/api/v1/flight/${id}/arrival-parking-position`, {
      body: JSON.stringify({ arrivalParkingPositionId }),
      method: "PATCH",
    });
  }

  async assignArrivalRunway(id: string, arrivalRunwayId: string): Promise<void> {
    return this.fetchWithAuth<void>(`/api/v1/flight/${id}/arrival-runway`, {
      body: JSON.stringify({ arrivalRunwayId }),
      method: "PATCH",
    });
  }
}

export class PublicFlightService extends AbstractApiService {
  async fetchById(id: string): Promise<Flight> {
    const response = await this.request<ApiFlightResponse>(`/api/v1/flight/${id}`);

    return new Flight(response);
  }

  async fetchFlightPath(id: string): Promise<FlightPathElement[]> {
    return this.request<FlightPathElement[]>(`/api/v1/flight/${id}/path`);
  }

  async fetchOfpByFlightId(id: string): Promise<FlightOfp> {
    return this.request<FlightOfp>(`/api/v1/flight/${id}/ofp`);
  }

  async fetchLoadsheets(id: string): Promise<Loadsheets> {
    const response = await this.request<ApiFlightLoadsheetResponse[]>(loadsheetUrl(id));

    return latestLoadsheets(response.map(parseFlightLoadsheet));
  }
}
