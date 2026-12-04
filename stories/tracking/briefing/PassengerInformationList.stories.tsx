import type { Meta, StoryObj } from "@storybook/react-vite";
import React, { useState } from "react";
import { expect, userEvent, within } from "storybook/test";
import { type CabinSeatMap, Deck } from "~/features/cabin-layout/model";
import { PassengerInformationList } from "~/features/flight/components/Briefing/PassengerInformationList";
import { type ManifestPassenger, PassengerStatus, SpecialServiceRequest } from "~/features/flight/model";
import { natManifest, natSeatMap } from "../../fixtures/briefing";
import { atWidth, onCard } from "../../support/frames";

function Stateful({ passengers, seatMap }: { passengers: ManifestPassenger[]; seatMap: CabinSeatMap | null }) {
  const [request, setRequest] = useState<SpecialServiceRequest | null>(null);
  const manifest = {
    flightId: "lh82",
    cabinLayout: natSeatMap.layoutId,
    cabinLayoutRevision: natSeatMap.revision,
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
  title: "Tracking/Briefing/Passenger information list",
  component: Stateful,
  decorators: [onCard, atWidth(688)],
  args: { passengers: natManifest, seatMap: natSeatMap },
  argTypes: { passengers: { control: false }, seatMap: { control: false } },
  parameters: {
    docs: {
      description: {
        component:
          "The PIL: every passenger by seat, with the code of any special service request (spelled out on hover) and no-shows marked, or the same passengers on the cabin drawing, nose up. The filter narrows either to one request. Seeded LH82 manifest, 348 passengers on the Lufthansa 747-8.",
      },
    },
  },
} satisfies Meta<typeof Stateful>;

export default meta;

type Story = StoryObj<typeof meta>;

const showSeatMap = (canvas: ReturnType<typeof within>) =>
  userEvent.click(canvas.getByRole("button", { name: "Show passengers: Seat map" }));

export const EveryPassenger: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(canvas.getAllByRole("row").slice(1)).toHaveLength(natManifest.length);
    await expect(canvas.getByText(String(natManifest.length))).toBeInTheDocument();
    await expect(canvas.getByRole("group", { name: "Requests" })).toBeInTheDocument();
    await expect(canvasElement.querySelector("[data-seat]")).not.toBeVisible();
  },
};

export const UnaccompaniedMinors: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", { name: /^UMNR/ }));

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
    await expect(canvas.queryByRole("button", { name: /^All/ })).not.toBeInTheDocument();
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
    await userEvent.click(canvas.getByRole("button", { name: /^UMNR/ }));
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

export const SideBySide: Story = {
  decorators: [
    (Story) => (
      <div style={{ width: 992 }}>
        <Story />
      </div>
    ),
  ],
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
