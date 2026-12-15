import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, userEvent, within } from "storybook/test";
import type { CabinClass } from "~/features/cabin-layout/model/cabinLayout.model";
import { PassengersSummaryCard } from "~/features/flight/components/Briefing/PassengersSummaryCard";
import {
  type FlightLoadsheet,
  FlightServiceType,
  type ManifestPassenger,
  PassengerStatus,
} from "~/features/flight/model/flight.model";
import { natLoadsheets, natManifest } from "../../../fixtures/briefing";
import { atWidth } from "../../../support/frames";

type Split = Partial<Record<CabinClass, number>>;

const SEATED: Split = { first: 7, business: 76, premium_economy: 30, economy: 235 };
const BOARDED: Split = { first: 7, business: 50, premium_economy: 27, economy: 212 };
const LATE_CHANGES: Split = { first: 7, business: 73, premium_economy: 30, economy: 239 };

const UNCHANGED = "No change from the preliminary loadsheet";

const preliminary = natLoadsheets.preliminary as FlightLoadsheet;

const final: FlightLoadsheet = {
  ...preliminary,
  id: "final",
  revision: 3,
  isFinal: true,
  finalisedAt: preliminary.issuedAt,
  passengers: 296,
  passengersByCabin: BOARDED,
};

function withNoShows(passengers: ManifestPassenger[], boarded: Split): ManifestPassenger[] {
  const seen = new Map<CabinClass, number>();

  return passengers.map((passenger) => {
    const position = (seen.get(passenger.cabin) ?? 0) + 1;
    seen.set(passenger.cabin, position);

    return position > (boarded[passenger.cabin] ?? 0) ? { ...passenger, status: PassengerStatus.NoShow } : passenger;
  });
}

const boardedManifest = withNoShows(natManifest, BOARDED);
const economyManifest = natManifest.filter((passenger) => passenger.cabin === "economy").slice(0, 174);

const meta = {
  title: "Current flight/Briefing/Preflight/Passengers summary card",
  component: PassengersSummaryCard,
  decorators: [atWidth(380)],
  args: {
    serviceType: FlightServiceType.Passenger,
    loadsheets: natLoadsheets,
    passengers: natManifest,
    manifest: { flightId: "lh82", revision: 1, regeneratedAt: null },
    href: "#pil",
  },
  argTypes: {
    loadsheets: { control: false },
    passengers: { control: false },
  },
  parameters: {
    docs: {
      description: {
        component:
          "Passengers in the preflight briefing, as a tinted card: the total leads, travellers in their seats sit at the end of its row, and a tile per cabin gives the count and its share. The switch reads the preliminary or the final loadsheet; it opens on the final once boarding has finished, where every figure shows how far it moved from the preliminary (+4, −3) or a mark that it did not. A loadsheet issued without a cabin split shows the split its passengers were seated to, and one recorded before the split was kept shows the total alone. The whole card opens the passenger information list, and its footer always gives the manifest's revision: 1 for the first, one more each time operations change the preliminary loadsheet. On a cargo flight the card counts supernumeraries from the loadsheet alone, drawn as jump seats, with no cabins and no list to open.",
      },
    },
  },
} satisfies Meta<typeof PassengersSummaryCard>;

export default meta;

type Story = StoryObj<typeof meta>;

export const PreliminaryLoadsheet: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "A seeded FRA–JFK flight before boarding finishes: 348 passengers seated across four cabins. Final waits for its loadsheet.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const cabins = within(canvas.getByRole("list", { name: "Passengers by cabin" }));

    await expect(canvas.getByText("348")).toBeInTheDocument();
    await expect(canvas.getByText("on the preliminary loadsheet")).toBeInTheDocument();
    await expect(cabins.getAllByRole("listitem")).toHaveLength(4);
    await expect(cabins.getByText("Premium economy")).toBeInTheDocument();
    await expect(cabins.getByText("67%")).toBeInTheDocument();
    await expect(canvas.getByRole("button", { name: "Final" })).toBeDisabled();
    await expect(canvas.getByRole("link", { name: "Passenger list" })).toHaveAttribute("href", "/#pil");
    await expect(canvas.getByText(/Manifest revision/)).toHaveTextContent("Manifest revision 1");
  },
};

export const NewManifestVersion: Story = {
  args: {
    manifest: { flightId: "lh82", revision: 2, regeneratedAt: "2026-12-14T09:42:00.000Z" },
  },
  beforeEach: () => {
    window.localStorage.removeItem("manifest-version-seen:lh82");
    return () => window.localStorage.removeItem("manifest-version-seen:lh82");
  },
  parameters: {
    docs: {
      description: {
        story:
          "Operations issued a new version of the passenger manifest after the pilot checked in: the card says so, and when, above the figures, until the pilot dismisses it, and the footer reads revision 2. A later version brings it back.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(canvas.getByText("New manifest version available")).toBeInTheDocument();
    await expect(canvas.getByText(/after\s+check-in/)).toBeInTheDocument();
    await expect(canvas.getByText("348")).toBeInTheDocument();
    await expect(canvas.getByText(/Manifest revision/)).toHaveTextContent("Manifest revision 2");

    await userEvent.click(canvas.getByRole("button", { name: "Dismiss New manifest version available" }));

    await expect(canvas.queryByText("New manifest version available")).not.toBeInTheDocument();
    await expect(canvas.getByText("348")).toBeInTheDocument();
  },
};

export const BoardingFinished: Story = {
  args: {
    loadsheets: { preliminary: { ...preliminary, passengersByCabin: SEATED }, final },
    passengers: boardedManifest,
  },
  parameters: {
    docs: {
      description: {
        story:
          "Boarding has finished with 296 of the 348 aboard. The card opens on the final loadsheet, each figure marked with how far it moved from the preliminary; Preliminary shows the plan it started from.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(canvas.getByText("296")).toBeInTheDocument();
    await expect(canvas.getByText("on the final loadsheet")).toBeInTheDocument();
    await expect(canvas.getByText("50")).toBeInTheDocument();
    await expect(canvas.getByText("−52")).toBeInTheDocument();
    await expect(canvas.getByText("−26")).toBeInTheDocument();
    await expect(canvas.getByText("26 fewer than the preliminary loadsheet")).toBeInTheDocument();
    await expect(canvas.getAllByTitle(UNCHANGED)).toHaveLength(1);

    await userEvent.click(canvas.getByRole("button", { name: "Preliminary" }));

    await expect(canvas.getByText("348")).toBeInTheDocument();
    await expect(canvas.getByText("on the preliminary loadsheet")).toBeInTheDocument();
    await expect(canvas.getByText("76")).toBeInTheDocument();
    await expect(canvas.queryByText("−52")).not.toBeInTheDocument();
  },
};

export const IssuedBeforeSplitsWereKept: Story = {
  args: {
    loadsheets: { preliminary, final: { ...final, passengersByCabin: null } },
    passengers: boardedManifest,
  },
  parameters: {
    docs: {
      description: {
        story:
          "A flight from before loadsheets kept their cabin split. The final reads its split from the boarded passengers; the preliminary has nothing left to read it from, so it shows the total alone.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(canvas.getByText("296")).toBeInTheDocument();
    await expect(canvas.getByText("−52")).toBeInTheDocument();
    await expect(canvas.getByText("50")).toBeInTheDocument();
    await expect(canvas.queryByText("−26")).not.toBeInTheDocument();

    await userEvent.click(canvas.getByRole("button", { name: "Preliminary" }));

    await expect(canvas.getByText("348")).toBeInTheDocument();
    await expect(canvas.getByText("No cabin split on this loadsheet.")).toBeInTheDocument();
  },
};

export const AFewLateChanges: Story = {
  args: {
    loadsheets: {
      preliminary: { ...preliminary, passengersByCabin: SEATED },
      final: { ...final, passengers: 349, passengersByCabin: LATE_CHANGES },
    },
  },
  parameters: {
    docs: {
      description: {
        story:
          "Three business passengers stayed behind and four joined economy at the gate. The total is one up; First and Premium economy are marked unchanged.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(canvas.getByText("+1")).toBeInTheDocument();
    await expect(canvas.getByText("−3")).toBeInTheDocument();
    await expect(canvas.getByText("+4")).toBeInTheDocument();
    await expect(canvas.getAllByTitle(UNCHANGED)).toHaveLength(2);
  },
};

export const NothingChanged: Story = {
  args: {
    loadsheets: {
      preliminary: { ...preliminary, passengersByCabin: SEATED },
      final: { ...final, passengers: 348, passengersByCabin: SEATED },
    },
  },
  parameters: {
    docs: {
      description: {
        story: "Everyone booked boarded, in the cabin they booked: every figure carries the no-change mark.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getAllByTitle(UNCHANGED)).toHaveLength(5);
  },
};

export const OneCabin: Story = {
  args: {
    loadsheets: { preliminary: { ...preliminary, passengers: 174, passengersByCabin: { economy: 174 } }, final: null },
    passengers: economyManifest,
  },
  play: async ({ canvasElement }) => {
    const cabins = within(within(canvasElement).getByRole("list", { name: "Passengers by cabin" }));

    await expect(cabins.getAllByRole("listitem")).toHaveLength(1);
    await expect(cabins.getByText("100%")).toBeInTheDocument();
  },
};

export const NarrowCard: Story = {
  decorators: [atWidth(300)],
  args: BoardingFinished.args,
  parameters: {
    docs: {
      description: {
        story:
          "Below 20rem of card width the travellers step aside and the total keeps the row. The cabins stay two to a row; a long cabin name wraps.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const cabins = within(canvasElement).getByRole("list", { name: "Passengers by cabin" });

    await expect(getComputedStyle(cabins).gridTemplateColumns.split(" ")).toHaveLength(2);
  },
};

export const NoOneBooked: Story = {
  args: {
    loadsheets: {
      preliminary: { ...preliminary, passengers: 0, passengersByCabin: { business: 0, economy: 0 } },
      final: null,
    },
    passengers: [],
  },
  parameters: {
    docs: {
      description: {
        story: "A flight with no one booked: the total says it, with no travellers, tiles or note.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(canvas.getByText("0")).toBeInTheDocument();
    await expect(canvas.queryByRole("list", { name: "Passengers by cabin" })).not.toBeInTheDocument();
    await expect(canvas.queryByText("No cabin split on this loadsheet.")).not.toBeInTheDocument();
  },
};

const freighter = { ...preliminary, passengers: 2, passengersByCabin: null };

export const Supernumeraries: Story = {
  args: {
    serviceType: FlightServiceType.Cargo,
    loadsheets: { preliminary: freighter, final: null },
    passengers: [],
  },
  parameters: {
    docs: {
      description: {
        story:
          "A freighter carrying two supernumeraries. The card names them, counts them from the loadsheet and draws a jump seat for each; there are no cabins to split and no passenger list to open.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(canvas.getByRole("heading", { name: "Supernumeraries" })).toBeInTheDocument();
    await expect(canvas.getByText("2")).toBeInTheDocument();
    await expect(canvas.getByText("on the preliminary loadsheet")).toBeInTheDocument();
    await expect(canvas.queryByRole("link")).not.toBeInTheDocument();
    await expect(canvas.queryByText("No cabin split on this loadsheet.")).not.toBeInTheDocument();
  },
};

export const SupernumeraryJoined: Story = {
  args: {
    serviceType: FlightServiceType.Cargo,
    loadsheets: {
      preliminary: freighter,
      final: { ...final, passengers: 3, passengersByCabin: { business: 3 } },
    },
    passengers: [],
  },
  parameters: {
    docs: {
      description: {
        story:
          "A third supernumerary joined before the final loadsheet. The total shows it; a split by cabin on a freighter's loadsheet is left unread.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(canvas.getByText("3")).toBeInTheDocument();
    await expect(canvas.getByText("+1")).toBeInTheDocument();
    await expect(canvas.queryByRole("list", { name: "Passengers by cabin" })).not.toBeInTheDocument();
  },
};

export const NoSupernumeraries: Story = {
  args: {
    serviceType: FlightServiceType.Cargo,
    loadsheets: { preliminary: { ...freighter, passengers: 0 }, final: null },
    passengers: [],
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(canvas.getByRole("heading", { name: "Supernumeraries" })).toBeInTheDocument();
    await expect(canvas.getByText("0")).toBeInTheDocument();
    await expect(canvasElement.querySelector("svg")).toBeNull();
  },
};
