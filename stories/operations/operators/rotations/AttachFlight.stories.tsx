import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, waitFor, within } from "storybook/test";
import { type Flight, FlightPhase, FlightStatus } from "~/features/flight";
import { AttachFlightModal } from "~/features/rotation/components/AttachFlightModal";
import { RotationLeg } from "~/features/rotation/model/rotation.model";
import { americanAirlines, shuttleLegs } from "../../../fixtures/fleet";
import { flightFixture } from "../../../fixtures/flights";
import { withApi } from "../../../support/api";
import { openedDialog } from "../../../support/modal";

const TITLE = "Attach flight to BOS → PHL";

function plannedFlight(id: string, registration: string, flightNumber = "AA4912", status = FlightStatus.Created) {
  const flight = flightFixture({ status });
  flight.id = id;
  flight.flightNumber = flightNumber;
  flight.aircraft = { ...flight.aircraft, registration };

  return flight;
}

const onN724an = plannedFlight("0f3a5c7e-91b2-4d48-8e6a-2c4b7d9f1a03", "N724AN");
const typedWithASpace = plannedFlight("6b8d0f2a-3c4e-4a5b-9d7c-8e1f2a3b4c5d", "N735AL", "AA 4912");
const released = plannedFlight("9e7c5a3b-1d2f-4e6a-8b0c-4d6e8f0a2b4c", "N736AL", "AA4912", FlightStatus.Ready);
const anotherFlightNumber = plannedFlight("3d5f7b9a-2c4e-4f6a-8d0b-1e3a5c7e9f2b", "N724AN", "AA4913");

function upcomingFlights(flights: Flight[]) {
  return fn(async () => ({ flights, totalCount: flights.length }));
}

const withMatches = upcomingFlights([onN724an, released, anotherFlightNumber, typedWithASpace]);
const withoutMatches = upcomingFlights([released, anotherFlightNumber]);

const meta = {
  title: "Operations/Operators/Rotations/Attach flight",
  component: AttachFlightModal,
  decorators: [withApi({ flightService: { fetchAllFlights: withMatches } })],
  args: {
    operatorId: americanAirlines.id,
    leg: new RotationLeg(shuttleLegs[0]),
    onAttach: fn(async () => true),
    onClose: fn(),
  },
  argTypes: {
    leg: { control: false },
    onAttach: { control: false },
    onClose: { control: false },
  },
  parameters: {
    docs: {
      description: {
        component:
          "Opens from Attach flight on a leg of a ready or in-progress rotation's page, for Operations. It lists the operator's upcoming flights that can fly the leg: the same flight number, ignoring spaces and case, the same departure and arrival, and still only planned, not yet released to the pilot. Attaching one ties the flight to the leg, so the pilot flies the rotation leg by leg. It has no confirm of its own, only Close.",
      },
    },
  },
} satisfies Meta<typeof AttachFlightModal>;

export default meta;

type Story = StoryObj<typeof meta>;

export const MatchingFlights: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "Of four upcoming AA flights, two can fly AA4912 from Boston to Philadelphia: one on N724AN and one typed with a space on N735AL. The one already released to its pilot and AA4913 are left out. Operations attach the one on N735AL.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, TITLE);
    await waitFor(() => expect(withMatches).toHaveBeenCalledWith({ phase: FlightPhase.Upcoming }));

    const rows = await dialog.findAllByRole("listitem");
    await expect(rows).toHaveLength(2);
    await expect(rows[0]).toHaveTextContent("BOS → PHL · N724AN");
    await expect(rows[1]).toHaveTextContent("BOS → PHL · N735AL");
    await expect(dialog.queryByText(/N736AL/)).toBeNull();
    await expect(dialog.queryByText("AA4913")).toBeNull();

    await userEvent.click(within(rows[1]).getByRole("button", { name: "Attach" }));

    await waitFor(() => expect(args.onAttach).toHaveBeenCalledWith(typedWithASpace.id));
    await waitFor(() => expect(args.onClose).toHaveBeenCalled());
  },
};

export const NoMatchingFlight: Story = {
  decorators: [withApi({ flightService: { fetchAllFlights: withoutMatches } })],
  parameters: {
    docs: {
      description: {
        story:
          "No upcoming AA4912 from Boston to Philadelphia is waiting, so the dialog says to plan one first in Plan new flight.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, TITLE);

    await expect(await dialog.findByText(/No available/)).toHaveTextContent(
      "No available AA4912 flight (BOS → PHL) was found. Create one in “Plan new flight” first.",
    );
    await expect(dialog.queryByRole("button", { name: "Attach" })).toBeNull();
    await expect(args.onAttach).not.toHaveBeenCalled();
  },
};

export const LoadingFlights: Story = {
  decorators: [withApi({ flightService: { fetchAllFlights: () => new Promise<never>(() => {}) } })],
  parameters: {
    docs: {
      description: { story: "The upcoming flights haven't loaded yet." },
    },
  },
  play: async ({ canvasElement }) => {
    const dialog = await openedDialog(canvasElement, TITLE);

    await expect(dialog.getByText("Loading matching flights…")).toBeInTheDocument();
    await expect(dialog.queryByRole("button", { name: "Attach" })).toBeNull();
  },
};

export const Refused: Story = {
  args: { onAttach: fn(async () => false) },
  parameters: {
    docs: {
      description: {
        story:
          "The API refused, because the flight was released meanwhile. The page's toast says why and the dialog stays open.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, TITLE);
    const [first] = await dialog.findAllByRole("listitem");
    await userEvent.click(within(first).getByRole("button", { name: "Attach" }));

    await waitFor(() => expect(args.onAttach).toHaveBeenCalledWith(onN724an.id));
    await expect(args.onClose).not.toHaveBeenCalled();
    await expect(dialog.getAllByRole("listitem")).toHaveLength(2);
  },
};

export const Closing: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "Operations close it without attaching anything: Close in the footer, the close button in its header and Escape all do. There is no confirm, so ⌘↵ does nothing.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, TITLE);
    await dialog.findAllByRole("listitem");
    await userEvent.keyboard("{Meta>}{Enter}{/Meta}");
    const [headerClose, footerClose] = dialog.getAllByRole("button", { name: "Close" });
    await userEvent.click(footerClose);
    await userEvent.click(headerClose);
    await userEvent.keyboard("{Escape}");

    await expect(args.onClose).toHaveBeenCalledTimes(3);
    await expect(args.onAttach).not.toHaveBeenCalled();
  },
};
