import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, waitFor, within } from "storybook/test";
import { FlightStatus } from "~/features/flight";
import { RotationLegsEditor } from "~/features/rotation/components/RotationLegsEditor";
import { RotationStatus } from "~/features/rotation/model/rotation.model";
import { americanAirlines, fleetAirports, rotationFixture, shuttleLegs } from "../../../fixtures/fleet";
import { withApi } from "../../../support/api";
import { dialogClosed, openedDialog } from "../../../support/modal";

const [bostonPhiladelphia, philadelphiaNewYork, newYorkBoston] = shuttleLegs;

const halfFlown = rotationFixture({
  status: RotationStatus.InProgress,
  legs: [
    {
      ...bostonPhiladelphia,
      flight: { id: "c2a4e6f8-0b1d-4c3e-9a5f-7b9d1e3f5a71", flightNumber: "AA4912", status: FlightStatus.Closed },
    },
    {
      ...philadelphiaNewYork,
      flight: { id: "d3b5f7a9-1c2e-4d4f-8b6a-8c0e2f4a6b82", flightNumber: "AA4913", status: FlightStatus.Created },
    },
    newYorkBoston,
  ],
});

async function openRemoval(canvasElement: HTMLElement, legIndex: number) {
  const legs = within(canvasElement).getAllByRole("listitem");
  await userEvent.click(within(legs[legIndex]).getByRole("button", { name: "Remove" }));

  return openedDialog(canvasElement, "Remove leg");
}

const meta = {
  title: "Operations/Operators/Rotations/Remove leg",
  component: RotationLegsEditor,
  decorators: [withApi({ flightService: { fetchAllFlights: async () => ({ flights: [], totalCount: 0 }) } })],
  args: {
    rotation: rotationFixture(),
    operatorId: americanAirlines.id,
    airports: fleetAirports,
    onAddLeg: fn(async () => true),
    onUpdateLeg: fn(async () => true),
    onRemoveLeg: fn(async () => true),
    onAttachFlight: fn(async () => true),
    onDetachFlight: fn(async () => true),
  },
  argTypes: {
    rotation: { control: false },
    airports: { control: false },
    onAddLeg: { control: false },
    onUpdateLeg: { control: false },
    onRemoveLeg: { control: false },
    onAttachFlight: { control: false },
    onDetachFlight: { control: false },
  },
  parameters: {
    docs: {
      description: {
        component:
          "Opens from Remove on a leg in the Legs card of a draft rotation's page, for Operations. It names the leg by flight number and route. Removing a leg can't be undone, so the confirm is red and never takes ⌘↵. A ready rotation's legs can't be removed.",
      },
    },
  },
} satisfies Meta<typeof RotationLegsEditor>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Confirming: Story = {
  parameters: {
    docs: {
      description: {
        story: "Operations remove the middle leg, AA4913 from Philadelphia to New York, and the dialog closes.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openRemoval(canvasElement, 1);
    await expect(dialog.getByText("AA4913")).toBeInTheDocument();
    await expect(dialog.getByText(/PHL → JFK/)).toBeInTheDocument();

    await userEvent.keyboard("{Meta>}{Enter}{/Meta}");
    await expect(args.onRemoveLeg).not.toHaveBeenCalled();

    await userEvent.click(dialog.getByRole("button", { name: "Remove leg" }));

    await waitFor(() => expect(args.onRemoveLeg).toHaveBeenCalledWith(philadelphiaNewYork.id));
    await dialogClosed(canvasElement);
  },
};

export const KeepingTheLeg: Story = {
  parameters: {
    docs: {
      description: { story: "Operations changed their mind: Cancel and Escape both close it without removing." },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openRemoval(canvasElement, 0);
    await expect(dialog.getByText("AA4912")).toBeInTheDocument();
    await userEvent.click(dialog.getByRole("button", { name: /^Cancel/ }));
    await dialogClosed(canvasElement);

    await openRemoval(canvasElement, 0);
    await userEvent.keyboard("{Escape}");
    await dialogClosed(canvasElement);

    await expect(args.onRemoveLeg).not.toHaveBeenCalled();
  },
};

export const Refused: Story = {
  args: { onRemoveLeg: fn(async () => false) },
  parameters: {
    docs: {
      description: {
        story:
          "The API refused the removal. The page's toast says why and reloads the rotation, and the dialog closes all the same, so the leg is still listed.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openRemoval(canvasElement, 2);
    await userEvent.click(dialog.getByRole("button", { name: "Remove leg" }));

    await waitFor(() => expect(args.onRemoveLeg).toHaveBeenCalledWith(shuttleLegs[2].id));
    await dialogClosed(canvasElement);
    await expect(within(canvasElement).getAllByRole("listitem")).toHaveLength(3);
  },
};

export const ReadyRotation: Story = {
  args: { rotation: rotationFixture({ status: RotationStatus.Ready }) },
  parameters: {
    docs: {
      description: {
        story:
          "Once the rotation is ready its legs are fixed: no leg offers Edit or Remove, only Attach flight for the flight that will fly it.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const card = within(canvasElement);

    await expect(card.queryByRole("button", { name: "Remove" })).toBeNull();
    await expect(card.queryByRole("button", { name: "Edit" })).toBeNull();
    await expect(card.getAllByRole("button", { name: "Attach flight" })).toHaveLength(3);
  },
};

export const InProgressRotation: Story = {
  args: { rotation: halfFlown },
  parameters: {
    docs: {
      description: {
        story:
          "The pilot has flown the first leg. The second leg's flight is attached but not yet released, so it can be detached; the last leg still waits for a flight. No leg can be removed.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const [flown, attached, open] = within(canvasElement).getAllByRole("listitem");

    await expect(within(flown).queryByRole("button")).toBeNull();
    await expect(within(attached).queryByRole("button", { name: "Attach flight" })).toBeNull();
    await expect(within(open).getByRole("button", { name: "Attach flight" })).toBeInTheDocument();
    await expect(within(canvasElement).queryByRole("button", { name: "Remove" })).toBeNull();

    await userEvent.click(within(attached).getByRole("button", { name: "Detach" }));
    await expect(args.onDetachFlight).toHaveBeenCalledWith(philadelphiaNewYork.id);
  },
};
