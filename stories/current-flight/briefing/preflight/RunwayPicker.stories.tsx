import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, waitFor, within } from "storybook/test";
import { AtisSource } from "~/features/airport";
import { SelectRunwayModal } from "~/features/flight/components/Modal/SelectRunwayModal";
import { justPublished } from "../../../fixtures/airportBriefing";
import { frankfurtRunways, frankfurtWeather, natFlight } from "../../../fixtures/briefing";
import { notamClosures } from "../../../fixtures/closures";
import assignments from "../../../fixtures/frankfurt-departure-assignments.json";
import { withApi } from "../../../support/api";

const frankfurt = natFlight().departureAirport;

const meta = {
  title: "Current flight/Briefing/Preflight/Runway picker",
  component: SelectRunwayModal,
  decorators: [
    withApi({
      airportService: { fetchClosures: async () => notamClosures(null) },
      runwayService: { fetchAll: async () => frankfurtRunways as never },
      terminalService: { fetchAll: async () => assignments.terminals as never },
    }),
  ],
  args: {
    airport: frankfurt,
    kind: "departure",
    weather: { status: "ready", reports: justPublished(frankfurtWeather) },
    atisSource: null,
    currentSelectionId: assignments.runway.id,
    select: fn(),
    cancel: fn(),
  },
  parameters: {
    docs: {
      description: {
        component:
          "Set and Change on a runway open this picker: the airport's runways beside MyPreflight Map, where the oval at a runway's end picks it too. Above them, the ATIS source (SayIntentions AI or the newest real ATIS), the provider and time of the ATIS shown, and the METAR wind. Each row reads designator, then chips, then the runway's size, surface and course: an ATIS chip with the information letter on each runway that ATIS puts in use for this end, and a wind chip with the wind along and across the runway, down for headwind and up for tailwind in amber. A runway the ATIS or a NOTAM closes is red on the map and says who closes it in its row; it can still be picked. The Operations flight page opens the same picker and loads the weather itself. LH82 at Frankfurt.",
      },
    },
  },
} satisfies Meta<typeof SelectRunwayModal>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Departure: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "SayIntentions information K departs from 18 and 25C and lands on 25L. The real departure ATIS, information R, departs from the same two.",
      },
    },
  },
  play: async () => {
    const body = within(document.body);

    await expect(await body.findAllByText("ATIS K: in use for departure")).toHaveLength(2);
    await waitFor(() => expect(document.querySelectorAll(".map-runway-end--picked")).toHaveLength(1));
    document.querySelector<HTMLElement>('[title="Runway 18"] .map-runway-end')?.click();
    await waitFor(() => expect(document.querySelector(".map-runway-end--picked")).toHaveTextContent(/^18/));
    await expect(body.getAllByText("ATIS K: in use for arrival")).toHaveLength(1);

    await userEvent.click(
      within(body.getByRole("group", { name: "ATIS source" })).getByRole("button", { name: "Real" }),
    );

    await expect(await body.findAllByText("ATIS R: in use for departure")).toHaveLength(2);
    await expect(body.queryByText(/in use for arrival/)).not.toBeInTheDocument();
  },
};

export const Arrival: Story = {
  args: { kind: "arrival", atisSource: AtisSource.Real, currentSelectionId: null },
  parameters: {
    docs: {
      description: {
        story: "Opened on Real, whose arrival ATIS, information T, lands on 25L and 25R.",
      },
    },
  },
  play: async () => {
    const body = within(document.body);

    await expect(await body.findAllByText("ATIS T: in use for arrival")).toHaveLength(2);
  },
};

export const ClosedByNotam: Story = {
  decorators: [
    withApi({
      airportService: { fetchClosures: async () => notamClosures(null, "07C", "25C") },
      runwayService: { fetchAll: async () => frankfurtRunways as never },
      terminalService: { fetchAll: async () => assignments.terminals as never },
    }),
  ],
  parameters: {
    docs: { description: { story: "A NOTAM closes 07C/25C, which ATIS K still departs from: the runway is red." } },
  },
  play: async () => {
    const body = within(document.body);

    await expect(await body.findAllByText("Closed by NOTAM A2841/26")).toHaveLength(2);
    await waitFor(() => expect(document.querySelectorAll("path.rw-surface--closed")).toHaveLength(1));
  },
};

export const OldAtis: Story = {
  args: { weather: { status: "ready", reports: frankfurtWeather } },
  parameters: {
    docs: {
      description: { story: "The ATIS is days old, which is said beside its time, so no runway is marked by it." },
    },
  },
  play: async () => {
    const body = within(document.body);

    await expect(await body.findByText(/days old$/)).toBeInTheDocument();
    await expect(body.queryByText(/^ATIS .*in use/)).not.toBeInTheDocument();
  },
};

export const NoAtis: Story = {
  args: { weather: { status: "ready", reports: [] } },
  parameters: {
    docs: {
      description: {
        story: "No source has an ATIS for the airport, so no runway is marked.",
      },
    },
  },
  play: async () => {
    const body = within(document.body);

    await expect(await body.findByText("None for this airport")).toBeInTheDocument();
    await expect(body.queryByText(/^ATIS .*in use/)).not.toBeInTheDocument();
  },
};
