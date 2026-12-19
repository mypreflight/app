import type { Meta, StoryObj } from "@storybook/react-vite";
import React, { useCallback, useMemo, useState } from "react";
import { expect, fn, userEvent, waitFor, within } from "storybook/test";
import { FlightHistoryPanel } from "~/features/flight/components/List/History/FlightHistoryPanel";
import { FlightHistoryStage } from "~/features/flight/components/List/History/FlightHistoryStage";
import {
  FlightHistoryStageContext,
  type FlightHistoryStage as FlightHistoryStageValue,
  type HistoryListStatus,
} from "~/features/flight/hooks/useFlightHistoryStage";
import { filterHistory, sameFlightIds } from "~/features/flight/model/calculation/flightHistory.calculation";
import { historyTracks } from "~/features/flight/model/calculation/historyOverview.calculation";
import { type HistoryFilter, type HistoryFlight, NO_HISTORY_FILTER } from "~/features/flight/model/flightHistory.model";
import { HISTORY_FLIGHTS, LONG_HISTORY_FLIGHTS } from "../../fixtures/flightHistory";

const PANEL_INSET = 424;
// A flight's row reads as its flight number first; the map's attribution links don't
const FLIGHT_ROW = /^[A-Z0-9]{2}\d+,/;

type Props = {
  status: HistoryListStatus;
  flights: HistoryFlight[];
  hovered: string | null;
  onRowsInView: (flightIds: ReadonlySet<string>) => void;
};

function FlightHistoryList({ status, flights, hovered, onRowsInView }: Props) {
  const [hoveredId, setHoveredId] = useState(hovered);
  const [filter, setFilter] = useState<HistoryFilter>(NO_HISTORY_FILTER);
  const [rowsInView, setRowsInView] = useState<ReadonlySet<string> | null>(null);
  const reportRowsInView = useCallback(
    (flightIds: ReadonlySet<string>) => {
      onRowsInView(flightIds);
      setRowsInView((current) => (current !== null && sameFlightIds(current, flightIds) ? current : flightIds));
    },
    [onRowsInView],
  );
  const tracks = useMemo(() => historyTracks(flights), [flights]);
  const shownFlights = useMemo(() => filterHistory(flights, filter), [flights, filter]);
  const value: FlightHistoryStageValue = {
    flights,
    status,
    retry: fn(),
    filter,
    setFilter,
    shownFlights,
    tracks,
    hoveredId,
    setHoveredId,
    selectedId: null,
    open: fn(),
    readListScroll: () => 0,
    rememberListScroll: fn(),
    rowsInView,
    reportRowsInView,
    handoff: null,
    returnCamera: null,
    rememberStageCamera: fn(),
    panelInset: PANEL_INSET,
    setPanelInset: fn(),
    flightInsets: null,
    completeHandoff: fn(),
    cachedFlight: () => null,
    cachedPath: () => null,
    rememberFlightCamera: fn(),
    reportFlightInsets: fn(),
  };

  return (
    <FlightHistoryStageContext.Provider value={value}>
      <div className="relative h-[44rem] overflow-hidden rounded-2xl border border-gray-200 bg-gray-100 dark:border-gray-800 dark:bg-gray-950">
        <FlightHistoryStage parked={false} />
        <FlightHistoryPanel leaving={false} parked={false} />
      </div>
    </FlightHistoryStageContext.Provider>
  );
}

const meta = {
  title: "History/Flight history/List",
  component: FlightHistoryList,
  args: { status: "ready", flights: HISTORY_FLIGHTS, hovered: null, onRowsInView: fn() },
  argTypes: {
    status: { control: "inline-radio", options: ["loading", "ready", "failed"] },
    flights: { control: false },
    hovered: { control: false, description: "The flight pointed at, in the list or on the globe." },
    onRowsInView: { description: "The flights whose rows the list has in view, which the globe draws." },
  },
  parameters: {
    layout: "padded",
    docs: {
      description: {
        component: `
\`/flight-history\`: every flight the pilot captained and closed, in a list over a full-bleed globe, read in one
request (\`GET user/me/flight-history\`). Cancelled flights are not part of it.

- **List.** Grouped by the month flown, newest first, each month with its flights and block time. A row is the
  airline's fin, the flight number and route, the block time, the two cities and the date. A postage stamp marks the
  flight that was the pilot's first landing in its destination city, the one that earned its postcard. Pointing at or
  focusing a row highlights its flight on the globe and loads it; a click opens it.
- **Search and airlines.** The search finds flight numbers, airport codes and names, and cities, ignoring accents; a
  chip for each airline flown filters to it, by its fin and code, or its code alone for an airline without a fin. The
  rows follow the search as it is typed, while another airline fades the list out and back in (100 ms out, 160 ms in)
  with the globe's routes fading on the same beat.
- **Globe.** The flights whose rows are in view as grey lines, the outline of the path flown; scrolling the list adds
  and drops routes. A flight without a recorded path draws nothing. The flight pointed at turns Signal Indigo with its
  two airport codes. The globe sits on a quiet sky tint, centred in the space right of the list and framed on the
  latest ten flights.
- **Opening a flight.** The list slides away, the other flights fade, the globe flies to the flight and the flight's
  header and vertical profile slide in; the flight page's own map takes over at the same camera.

Below 768px the globe is a card above the list and a tap opens the flight directly.

The tracks here are synthetic.`,
      },
    },
  },
} satisfies Meta<typeof FlightHistoryList>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Overview: Story = {
  args: { hovered: "history-lh400" },
  parameters: {
    docs: {
      description: {
        story:
          "Six flights over two months and four airlines, one pointed at: its path in Signal Indigo with both airports, the others grey. CX845 recorded no path, so it draws nothing, and Breeze has no fin, so its chip reads MX alone. LH400 and LH401 were the pilot's first landings in New York and Frankfurt.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText("6 flights")).toBeVisible();
    await expect(canvas.getByRole("button", { name: "MX" }).querySelector("img")).toBeNull();
    await expect(canvas.getByRole("button", { name: "AA" }).querySelector("img")).not.toBeNull();
    await expect(canvas.getByRole("heading", { name: /December 2026/ })).toHaveTextContent("3 flights · 11h 43m");
    await expect(
      canvas.getByRole("link", {
        name: /^LH400, Frankfurt to New York, .*block time 9h 01m, first landing in New York$/,
      }),
    ).toBeVisible();
  },
};

export const FilteredByAirline: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "The American Airlines chip pressed: the list fades to its two flights, the count reads 2 of 6, and the other airlines' routes fade from the globe.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", { name: "AA" }));
    await expect(canvas.getByRole("button", { name: "AA" })).toHaveAttribute("aria-pressed", "true");
    await expect(canvas.getByText("2 of 6 flights")).toBeVisible();
    await waitFor(() => expect(canvas.queryByRole("link", { name: /^LH400/ })).toBeNull());
    await expect(canvas.getAllByRole("link", { name: FLIGHT_ROW })).toHaveLength(2);
  },
};

export const Searched: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "A search for a city written without its accents still finds it; a search that matches nothing offers to clear the filter.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const search = canvas.getByRole("searchbox", { name: "Find a flight, airport or city" });
    await userEvent.type(search, "hong kong");
    await expect(canvas.getByText("1 of 6 flights")).toBeVisible();
    await waitFor(() => expect(canvas.getAllByRole("link", { name: FLIGHT_ROW })).toHaveLength(1));
    await expect(canvas.getByRole("link", { name: /^CX845, New York to Hong Kong/ })).toBeVisible();
    await userEvent.clear(search);
    await userEvent.type(search, "zurich");
    await waitFor(() => expect(canvas.getByText(/No flights match/)).toBeVisible());
    await userEvent.click(canvas.getByRole("button", { name: "Clear the filter" }));
    await waitFor(() => expect(canvas.getAllByRole("link", { name: FLIGHT_ROW })).toHaveLength(6));
    await expect(search).toHaveValue("");
  },
};

// The element the list scrolls in: its own from 768px, the stage around it below
function scrollerOf(row: HTMLElement): HTMLElement {
  for (let element = row.parentElement; element !== null; element = element.parentElement) {
    if (element.scrollHeight > element.clientHeight && window.getComputedStyle(element).overflowY !== "visible") {
      return element;
    }
  }
  throw new Error("The list does not scroll");
}

const longHistoryRowsInView = fn<(flightIds: ReadonlySet<string>) => void>();

export const LongHistory: Story = {
  args: { flights: LONG_HISTORY_FLIGHTS, onRowsInView: longHistoryRowsInView },
  parameters: {
    docs: {
      description: {
        story:
          "Forty flights, more than the list shows at once. The globe draws only the flights whose rows are in view, and scrolling the list adds the routes of the rows it brings in and drops those it takes out.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const lastReport = () => longHistoryRowsInView.mock.calls.at(-1)?.[0] ?? new Set<string>();
    await waitFor(() => expect(lastReport().has("history-long-1")).toBe(true));
    await expect(lastReport().has("history-long-40")).toBe(false);

    const [firstRow] = canvas.getAllByRole("link", { name: FLIGHT_ROW });
    const scroller = scrollerOf(firstRow);
    scroller.scrollTop = scroller.scrollHeight;
    await waitFor(() => expect(lastReport().has("history-long-40")).toBe(true));
    await expect(lastReport().has("history-long-1")).toBe(false);
  },
};

export const Loading: Story = {
  args: { status: "loading", flights: [] },
};

export const NoFlights: Story = {
  args: { flights: [] },
};

export const LoadFailed: Story = {
  args: { status: "failed", flights: [] },
};
