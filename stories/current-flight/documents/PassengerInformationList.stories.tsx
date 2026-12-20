import type { Meta, StoryObj } from "@storybook/react-vite";
import React, { useState } from "react";
import { expect, userEvent, waitFor, within } from "storybook/test";
import { type CabinSeatMap, Deck } from "~/features/cabin-layout/model/cabinLayout.model";
import { PassengerInformationList } from "~/features/flight/components/Briefing/PassengerInformationList";
import { type ManifestPassenger, PassengerStatus, SpecialServiceRequest } from "~/features/flight/model/flight.model";
import tripleSevenSeatMap from "../../fixtures/boston-philadelphia-777-seat-map.json";
import { natManifest, natSeatMap, natSeatMapWithoutPositions } from "../../fixtures/briefing";
import { atWidth, onCard } from "../../support/frames";

type StatefulProps = {
  passengers: ManifestPassenger[];
  seatMap: CabinSeatMap | null;
  regeneratedAt?: string | null;
};

function Stateful({ passengers, seatMap, regeneratedAt = null }: StatefulProps) {
  const [request, setRequest] = useState<SpecialServiceRequest | null>(null);
  const manifest = {
    flightId: "lh82",
    cabinLayout: natSeatMap.layoutId,
    cabinLayoutRevision: natSeatMap.revision,
    regeneratedAt,
    revision: regeneratedAt === null ? 1 : 2,
    passengerCount: passengers.length,
    passengersByCabin: {},
    passengers,
  };

  return (
    <PassengerInformationList
      manifest={manifest}
      seatMap={seatMap}
      mismatch={null}
      request={request}
      onRequestChange={setRequest}
    />
  );
}

const meta = {
  title: "Current flight/Documents/Passenger information list",
  component: Stateful,
  decorators: [onCard, atWidth(688)],
  args: { passengers: natManifest, seatMap: natSeatMap },
  argTypes: { passengers: { control: false }, seatMap: { control: false } },
  parameters: {
    docs: {
      description: {
        component:
          "The PIL: every passenger by seat, with the code of any special service request (spelled out on hover) and no-shows marked, and the same passengers on the cabin drawing, nose up: beside the list when the panel is wide enough, behind a switch when it isn't. Side by side, pointing at a row highlights its seat and pointing at a seat highlights its row. The Request select narrows both to one code. Seeded LH82 manifest, 348 passengers on the Lufthansa 747-8.",
      },
    },
  },
} satisfies Meta<typeof Stateful>;

export default meta;

type Story = StoryObj<typeof meta>;

const requestSelect = (canvas: ReturnType<typeof within>) => canvas.getByRole("combobox", { name: "Request" });

const wide: Story["decorators"] = [
  (Story) => (
    <div style={{ width: 992 }}>
      <Story />
    </div>
  ),
];

const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

function capHeight(element: Element | null | undefined): HTMLElement {
  const box = element as HTMLElement;
  box.style.maxHeight = "320px";
  box.style.overflowY = "auto";
  return box;
}

function isInside(element: Element | null, box: HTMLElement, topInset = 0): boolean {
  const inner = (element as HTMLElement).getBoundingClientRect();
  const outer = box.getBoundingClientRect();
  return inner.top >= outer.top + topInset - 1 && inner.bottom <= outer.bottom + 1;
}

const showSeatMap = (canvas: ReturnType<typeof within>) =>
  userEvent.click(canvas.getByRole("button", { name: "Show passengers: Seat map" }));

export const EveryPassenger: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(canvas.getAllByRole("row").slice(1)).toHaveLength(natManifest.length);
    await expect(canvas.getByText(String(natManifest.length))).toBeInTheDocument();
    await expect(requestSelect(canvas)).toHaveDisplayValue("All passengers");
    await expect(canvasElement.querySelector("[data-seat]")).not.toBeVisible();
  },
};

export const NewVersionAfterCheckIn: Story = {
  args: { regeneratedAt: "2026-12-14T09:42:00.000Z" },
  beforeEach: () => {
    window.localStorage.removeItem("manifest-version-seen:lh82");
    return () => window.localStorage.removeItem("manifest-version-seen:lh82");
  },
  parameters: {
    docs: {
      description: {
        story:
          "Operations issued a new version of the passenger manifest after the pilot checked in, so the list opens by saying so, and when, until the pilot dismisses it.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(canvas.getByText("New manifest version available")).toBeInTheDocument();
    await expect(canvas.getAllByRole("row").slice(1)).toHaveLength(natManifest.length);

    await userEvent.click(canvas.getByRole("button", { name: "Dismiss New manifest version available" }));

    await expect(canvas.queryByText("New manifest version available")).not.toBeInTheDocument();
  },
};

export const UnaccompaniedMinors: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.selectOptions(requestSelect(canvas), "UMNR");

    const rows = canvas.getAllByRole("row").slice(1);
    await expect(rows.length).toBeGreaterThan(0);
    for (const row of rows) {
      await expect(row).toHaveTextContent("Unaccompanied minor");
    }
  },
};

export const NoRequests: Story = {
  args: { passengers: natManifest.map((passenger) => ({ ...passenger, ssr: null })) },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(canvas.getAllByRole("row").slice(1)).toHaveLength(natManifest.length);
    await expect(canvas.queryByRole("combobox", { name: "Request" })).not.toBeInTheDocument();
  },
};

const NO_SHOW_SEATS = new Set(natManifest.slice(0, 3).map((passenger) => passenger.designator));

export const NoShows: Story = {
  args: {
    passengers: natManifest.map((passenger) =>
      NO_SHOW_SEATS.has(passenger.designator) ? { ...passenger, status: PassengerStatus.NoShow } : passenger,
    ),
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const marked = canvas
      .getAllByRole("row")
      .slice(1)
      .filter((row) => within(row).queryByText("No-show") !== null);

    await expect(marked).toHaveLength(NO_SHOW_SEATS.size);
    for (const row of marked) {
      const seat = within(row).getAllByRole("cell")[0].textContent ?? "";
      await expect([...NO_SHOW_SEATS].some((designator) => seat.startsWith(designator))).toBe(true);
    }
  },
};

export const SeatMap: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await showSeatMap(canvas);

    await expect(canvas.queryByRole("table")).not.toBeInTheDocument();
    await expect(canvasElement.querySelectorAll("[data-seat]").length).toBeGreaterThan(0);
    await expect(canvas.getByText("Special service")).toBeInTheDocument();
    await expect(canvas.getByText(/nose to the top/)).toBeInTheDocument();
  },
};

const MAIN_DECK_MINORS = natManifest.filter(
  (passenger) => passenger.deck === Deck.Main && passenger.ssr === SpecialServiceRequest.UnaccompaniedMinor,
);

export const SeatMapOfUnaccompaniedMinors: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.selectOptions(requestSelect(canvas), "UMNR");
    await showSeatMap(canvas);

    const highlighted = [...canvasElement.querySelectorAll("[data-seat]")].filter((seat) =>
      seat.getAttribute("aria-label")?.includes("Unaccompanied minor"),
    );
    await expect(highlighted.map((seat) => seat.getAttribute("data-seat")).sort()).toEqual(
      MAIN_DECK_MINORS.map((passenger) => passenger.designator).sort(),
    );
  },
};

export const SeatMapUnavailable: Story = {
  args: { seatMap: null },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await showSeatMap(canvas);

    await expect(canvas.getByText(/could not be retrieved/)).toBeInTheDocument();
  },
};

export const SeatMapWithoutPositions: Story = {
  args: { seatMap: natSeatMapWithoutPositions },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await showSeatMap(canvas);

    await expect(canvas.getByText(/can't be drawn, because where its seats are isn't published/)).toBeVisible();
    await expect(canvasElement.querySelector("[data-seat]")).not.toBeInTheDocument();
  },
};

export const SideBySideWithoutPositions: Story = {
  args: { seatMap: natSeatMapWithoutPositions },
  decorators: wide,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(canvas.getAllByRole("row").slice(1)).toHaveLength(natManifest.length);
    await expect(canvas.getByText(/can't be drawn, because where its seats are isn't published/)).toBeVisible();
    await expect(canvasElement.querySelector("[data-seat]")).not.toBeInTheDocument();
  },
};

export const SideBySide: Story = {
  decorators: wide,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(canvas.queryByRole("button", { name: "Show passengers: Seat map" })).not.toBeInTheDocument();
    await expect(canvas.getAllByRole("row").slice(1)).toHaveLength(natManifest.length);
    await expect(canvasElement.querySelector("[data-seat]")).toBeVisible();
    await expect(canvas.getByRole("columnheader", { name: "PNR" })).toBeVisible();
  },
};

const LONG_NAME = "Maksymilian Konstanty Krasowiecki-Wierzbicki";

export const LongName: Story = {
  args: {
    passengers: natManifest.map((passenger, index) => (index === 0 ? { ...passenger, name: LONG_NAME } : passenger)),
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const long = canvas.getByText(LONG_NAME);
    const short = canvas.getByText(natManifest[1].name);

    await expect(long.scrollWidth).toBeGreaterThan(long.clientWidth);
    await userEvent.hover(long);
    await expect(long).toHaveAttribute("title", LONG_NAME);
    await userEvent.hover(short);
    await expect(short).toHaveAttribute("title", "");
  },
};

export const RowPointsAtItsSeat: Story = {
  decorators: wide,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const pane = capHeight(canvasElement.querySelector("[data-seat]")?.closest(".md\\:overflow-y-auto"));
    const farRow = canvasElement.querySelector<HTMLElement>('tr[data-seat-key="main:45C"]');

    await userEvent.hover(within(farRow as HTMLElement).getByText("45C"));

    const farSeat = canvasElement.querySelector('[data-seat="45C"]');
    await expect(farSeat).toHaveAttribute("data-highlighted");
    await waitFor(() => expect(isInside(farSeat, pane)).toBe(true));

    const upperRow = canvasElement.querySelector<HTMLElement>('tr[data-seat-key="upper:84C"]');
    await userEvent.hover(within(upperRow as HTMLElement).getByText("84C"));

    await expect(canvas.getByRole("button", { name: /^Upper deck/ })).toHaveAttribute("aria-pressed", "true");
    const seat = canvasElement.querySelector('[data-seat="84C"]');
    await expect(seat).toBeVisible();
    await expect(seat).toHaveAttribute("data-highlighted");
    await expect(upperRow).toHaveAttribute("data-highlighted");
  },
};

export const SeatPointsAtItsRow: Story = {
  decorators: wide,
  play: async ({ canvasElement }) => {
    const box = capHeight(canvasElement.querySelector("table")?.closest(".overflow-auto"));
    box.scrollTop = box.scrollHeight;
    const headHeight = canvasElement.querySelector("thead")?.getBoundingClientRect().height ?? 0;

    await userEvent.hover(canvasElement.querySelector('[data-seat="01A"]') as HTMLElement);

    const row = canvasElement.querySelector('tr[data-seat-key="main:01A"]') as HTMLElement;
    await expect(row).toHaveAttribute("data-highlighted");
    await waitFor(() => expect(isInside(row, box, headHeight)).toBe(true));
    await pause(300);
    await expect(within(document.body).queryByRole("tooltip", { name: /01A/ })).not.toBeInTheDocument();
  },
};

export const NarrowSeatMapKeepsItsTooltip: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await showSeatMap(canvas);

    await userEvent.hover(canvasElement.querySelector('[data-seat="01A"]') as HTMLElement);

    await expect(await within(document.body).findByRole("tooltip", { name: /01A/ })).toBeVisible();
  },
};

export const RequestFromTheLinkNobodyHas: Story = {
  render: (args) => {
    const [request, setRequest] = useState<SpecialServiceRequest | null>(SpecialServiceRequest.Stretcher);
    return (
      <PassengerInformationList
        manifest={{
          flightId: "lh82",
          cabinLayout: natSeatMap.layoutId,
          cabinLayoutRevision: natSeatMap.revision,
          regeneratedAt: null,
          revision: 1,
          passengerCount: args.passengers.length,
          passengersByCabin: {},
          passengers: args.passengers,
        }}
        seatMap={args.seatMap}
        mismatch={null}
        request={request}
        onRequestChange={setRequest}
      />
    );
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(requestSelect(canvas)).toHaveDisplayValue(/^STCR/);
    await userEvent.selectOptions(requestSelect(canvas), "");
    await expect(canvas.getAllByRole("row").slice(1)).toHaveLength(natManifest.length);
  },
};

function drawingPane(canvasElement: HTMLElement): HTMLElement {
  const pane = capHeight(canvasElement.querySelector("[data-seat]")?.closest(".md\\:overflow-y-auto"));
  pane.style.paddingRight = "17px";
  return pane;
}

export const DeckSwitchFitsBesideTheList: Story = {
  decorators: wide,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    drawingPane(canvasElement);
    await pause(100);

    const main = canvas.getByRole("button", { name: /^Main deck/ }).getBoundingClientRect();
    const upper = canvas.getByRole("button", { name: /^Upper deck/ }).getBoundingClientRect();
    await expect(upper.top).toBe(main.top);
  },
};

export const TripleSevenFitsBesideTheList: Story = {
  args: { seatMap: tripleSevenSeatMap as CabinSeatMap },
  decorators: wide,
  play: async ({ canvasElement }) => {
    const pane = drawingPane(canvasElement);
    await pause(100);

    await expect(pane.scrollWidth).toBeLessThanOrEqual(pane.clientWidth);
    for (const label of canvasElement.querySelectorAll<HTMLElement>("figure span.truncate")) {
      await expect(label.scrollWidth).toBeLessThanOrEqual(label.clientWidth);
    }
  },
};
