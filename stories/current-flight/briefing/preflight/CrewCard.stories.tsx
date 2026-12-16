import type { Meta, StoryObj } from "@storybook/react-vite";
import React, { useState } from "react";
import { expect, userEvent, waitFor, within } from "storybook/test";
import { type AuthContextType, UseAuth } from "~/app-state/useAuth";
import { BriefingDocumentDrawer } from "~/features/flight/components/Briefing/BriefingDocumentDrawer";
import { TINTED_PANEL } from "~/features/flight/components/Briefing/tintedCard";
import { CrewCard, CrewListButton } from "~/features/flight/components/Crew/CrewCard";
import { CrewList } from "~/features/flight/components/Crew/CrewList";
import type { FlightCrewState } from "~/features/flight/model/crewRoster.model";
import { type CrewMember, FlightServiceType, type Pilot } from "~/features/flight/model/flight.model";
import type { User } from "~/features/user/model/user.model";
import { atWidth } from "../../../support/frames";

const RICK: Pilot = {
  id: "fcf6f4bc-290d-43a9-843c-409cd47e143d",
  name: "Rick Doe",
  pilotLicenseId: "PL-0042",
  totalFlightTime: 1240,
};

const signedIn = {
  user: { id: RICK.id, name: RICK.name, email: "cabin-crew@example.com" } as User,
  isLoading: false,
} as AuthContextType;

function member(role: string, name: string): CrewMember {
  return {
    id: `${role}-${name.toLowerCase().replace(/\s+/g, "-")}`,
    name,
    email: `${name.toLowerCase().replace(/\s+/g, ".")}@example.com`,
    operatorId: "operator",
    role,
    createdAt: "2026-01-01T00:00:00.000Z",
  };
}

const LUFTHANSA_CABIN = [
  "Anna Schulz",
  "Lukas Braun",
  "Marie Zimmermann",
  "Paul Hartmann",
  "Laura Koch",
  "Tim Lange",
  "Sophie Krause",
  "Jan Schmitt",
  "Hannah Werner",
  "Niklas Meier",
  "Lea Lehmann",
  "David Schmid",
  "Emma Neumann",
  "Leon Schwarz",
  "Mia Kaiser",
  "Elias Vogel",
  "Nina Fuchs",
].map((name) => member("fa", name));

const SHORT_HAUL = [
  member("fo", "Daniel Hughes"),
  member("pu", "Karen Mitchell"),
  member("fa", "Laura Chen"),
  member("fa", "Megan Foster"),
  member("fa", "Rachel Kim"),
];

const TWO_CAPTAINS = [
  member("cpt", "Stefan Hoffmann"),
  member("fo", "Jonas Weber"),
  member("fo", "Julia Schneider"),
  member("pu", "Sabine Wolf"),
  ...LUFTHANSA_CABIN.slice(2),
];

const FULL_COMPLEMENT = [
  member("fo", "Felix Wagner"),
  member("fo", "Jonas Weber"),
  member("fo", "Lena Fischer"),
  member("pu", "Claudia Richter"),
  ...LUFTHANSA_CABIN,
];

const AUGMENTED = [
  member("fo", "Felix Wagner"),
  member("fo", "Julia Schneider"),
  member("pu", "Claudia Richter"),
  ...LUFTHANSA_CABIN.slice(0, 11),
];

type HarnessProps = {
  pilot: Pilot | null;
  serviceType: FlightServiceType;
  crew: FlightCrewState;
  passengers: number | null;
};

function CrewCardWithList({ pilot, serviceType, crew, passengers }: HarnessProps) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <CrewCard
        pilot={pilot}
        serviceType={serviceType}
        crew={crew}
        opener={<CrewListButton onClick={() => setOpen(true)} />}
      />
      {open && (
        <BriefingDocumentDrawer title="Crew" width="content" className={TINTED_PANEL} onClose={() => setOpen(false)}>
          <CrewList pilot={pilot} serviceType={serviceType} crew={crew} passengers={passengers} />
        </BriefingDocumentDrawer>
      )}
    </>
  );
}

const meta = {
  title: "Current flight/Briefing/Preflight/Crew card",
  component: CrewCardWithList,
  decorators: [
    atWidth(370),
    (Story) => (
      <UseAuth.Provider value={signedIn}>
        <Story />
      </UseAuth.Provider>
    ),
  ],
  args: {
    pilot: RICK,
    serviceType: FlightServiceType.Passenger,
    crew: { status: "ready", members: SHORT_HAUL },
    passengers: 296,
  },
  parameters: {
    docs: {
      description: {
        component:
          "Who flies the flight, at a glance: the captain in command as a portrait, then the flight deck and the cabin as stacks of faces with their headcounts, and the purser by name. A stack shows up to four faces; past that, three and a +N chip for the rest. The whole card opens the crew list in a side panel, like the nav log: the crew as flight deck + cabin, souls on board with the loadsheet's passengers, then every position by name, the captain marked In command. On the Preflight briefing the panel is a briefing document (?document=crew); on the Operations loadsheet and in flight history the card opens it in place.",
      },
    },
  },
} satisfies Meta<typeof CrewCardWithList>;

export default meta;

type Story = StoryObj<typeof meta>;

export const ShortHaul: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "A seeded BOS–PHL flight: the pilot and one first officer, a purser and three flight attendants. Signed in as the pilot.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(canvas.getByText("(you)")).toBeInTheDocument();
    await expect(canvas.getByText("Captain · In command")).toBeInTheDocument();
    await expect(canvas.getByText("Karen Mitchell")).toBeInTheDocument();
    await expect(canvas.getByRole("button", { name: "Crew list" })).toBeInTheDocument();
  },
};

export const OpensTheCrewList: Story = {
  args: { crew: { status: "ready", members: TWO_CAPTAINS }, passengers: 335 },
  parameters: {
    docs: {
      description: {
        story:
          "A seeded JFK–FRA flight with an augmented flight deck. The card shows three cabin faces and +13; the side panel counts 4 + 16 crew and 355 souls on board with the 335 passengers, lists the operating captain and first officer before the relief captain and first officer, lists all twenty, and Escape hands focus back to the card.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const opener = canvas.getByRole("button", { name: "Crew list" });

    await expect(canvas.getByText("+13")).toBeInTheDocument();
    await expect(canvas.queryByText("Nina Fuchs")).not.toBeInTheDocument();

    await userEvent.click(opener);

    const panel = await canvas.findByRole("dialog", { name: "Crew" });
    await expect(within(panel).getByText("Stefan Hoffmann")).toBeInTheDocument();
    await expect(within(panel).getByText("Nina Fuchs")).toBeInTheDocument();
    await expect(within(panel).getByText("Captain · In command")).toBeInTheDocument();
    await expect(within(panel).getByText("4 + 16")).toBeInTheDocument();
    await expect(within(panel).getByText("Captain · Relief pilot")).toBeInTheDocument();
    await expect(within(panel).getByText("First officer · Relief pilot")).toBeInTheDocument();
    await expect(within(panel).getByText("355")).toBeInTheDocument();

    await userEvent.keyboard("{Escape}");

    await waitFor(() => expect(canvas.queryByRole("dialog")).not.toBeInTheDocument());
    await waitFor(() => expect(opener).toHaveFocus());
  },
};

export const LongHaulFullComplement: Story = {
  args: { crew: { status: "ready", members: FULL_COMPLEMENT } },
  parameters: {
    docs: {
      description: {
        story:
          "The largest seeded complement: the pilot and three first officers, a purser and seventeen flight attendants, twenty-two on board.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(canvas.getByText("+15")).toBeInTheDocument();
  },
};

export const BeforeCheckIn: Story = {
  args: { pilot: null, crew: { status: "ready", members: AUGMENTED } },
  parameters: {
    docs: {
      description: {
        story:
          "Operations reading a Ready flight nobody has checked in to: the portrait waits for the pilot, and the rostered crew already shows.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(canvas.getByText("Not checked in")).toBeInTheDocument();
    await expect(canvas.queryByText(/In command/)).not.toBeInTheDocument();
  },
};

export const NoneAssigned: Story = {
  args: { crew: { status: "ready", members: [] }, passengers: null },
  parameters: {
    docs: {
      description: {
        story: "A flight created by hand, with no roster imported or assigned: only the pilot is on it.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(canvas.getByText("Captain only")).toBeInTheDocument();
    await expect(canvas.getByText("None assigned")).toBeInTheDocument();
  },
};

export const Cargo: Story = {
  args: {
    serviceType: FlightServiceType.Cargo,
    crew: { status: "ready", members: [member("fo", "James Carter")] },
    passengers: 2,
  },
  parameters: {
    docs: {
      description: {
        story:
          "A cargo flight carries no cabin, so the card leaves the cabin stack and the purser out. The crew list counts the two supernumeraries on the loadsheet among the souls on board.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(canvas.queryByText(/\bcabin\b/)).not.toBeInTheDocument();
    await expect(canvas.queryByText(/Purser/)).not.toBeInTheDocument();

    await userEvent.click(canvas.getByRole("button", { name: "Crew list" }));

    const panel = await canvas.findByRole("dialog", { name: "Crew" });
    await expect(within(panel).getByText("2 supernumeraries")).toBeInTheDocument();
  },
};

export const LongCommanderName: Story = {
  args: {
    pilot: { ...RICK, name: "Maximilian Hohenzollern-Weber" },
    crew: { status: "ready", members: FULL_COMPLEMENT },
  },
  parameters: {
    docs: {
      description: {
        story:
          "A long name wraps beside the illustration instead of being cut short; only past three lines does it end in an ellipsis.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const line = within(canvasElement).getByText("Maximilian Hohenzollern-Weber").closest(".line-clamp-3");
    await expect(line).not.toBeNull();
    await expect(line?.scrollHeight).toBeLessThanOrEqual((line?.clientHeight ?? 0) + 1);
  },
};

export const Loading: Story = {
  args: { crew: { status: "loading" } },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(canvas.queryByRole("button", { name: "Crew list" })).not.toBeInTheDocument();
  },
};

export const LoadFailed: Story = {
  args: { crew: { status: "failed" } },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(canvas.getByRole("alert")).toHaveTextContent("The crew could not be loaded.");
    await expect(canvas.queryByRole("button", { name: "Crew list" })).not.toBeInTheDocument();
  },
};

export const NarrowColumn: Story = {
  args: { crew: { status: "ready", members: FULL_COMPLEMENT } },
  decorators: [atWidth(280)],
  parameters: {
    docs: {
      description: {
        story:
          "The fourth column of the loadsheet row on a laptop: too narrow for the two stacks side by side, so the cabin drops under the flight deck.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const flightDeck = canvas.getByText("flight deck").parentElement as HTMLElement;
    const cabin = canvas.getByText("cabin").parentElement as HTMLElement;

    await expect(cabin.getBoundingClientRect().top).toBeGreaterThanOrEqual(flightDeck.getBoundingClientRect().bottom);
  },
};
