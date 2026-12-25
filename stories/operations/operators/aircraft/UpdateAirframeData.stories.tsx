import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, waitFor, within } from "storybook/test";
import { UpdateAirframeDataModal } from "~/features/aircraft/components/AircraftDetails/UpdateAirframeDataModal";
import { airportMarker, outlinesOf } from "../../../fixtures/airports";
import { fleetAirframes, fleetAirports, n117nn, n724an, newYork } from "../../../fixtures/fleet";
import { withApi } from "../../../support/api";
import { openedDialog } from "../../../support/modal";

const outlineOf = outlinesOf(fleetAirports);
const airframesLoaded = fn(async () => fleetAirframes);
const airportsLoaded = fn(async () => fleetAirports.map(airportMarker));

const n724anValues = {
  type: "B77W",
  registration: "N724AN",
  selcal: "AB-DG",
  baseAirportId: newYork.id,
  livery: "Heritage TWA (2019)",
  etopsThresholdMinutes: "180",
};

async function loadedDialog(canvasElement: HTMLElement) {
  const dialog = await openedDialog(canvasElement, "Update airframe data");
  await waitFor(() => expect(dialog.getByText("Boeing 777-300ER")).toBeInTheDocument());

  return dialog;
}

const meta = {
  title: "Operations/Operators/Aircraft/Update airframe data",
  component: UpdateAirframeDataModal,
  decorators: [
    withApi({
      airframeService: { fetchAll: airframesLoaded },
      airportService: { fetchMarkers: airportsLoaded, fetchOutline: outlineOf },
    }),
  ],
  args: {
    aircraft: n724an,
    save: fn(),
    cancel: fn(),
  },
  argTypes: {
    aircraft: { control: false },
    save: { control: false },
    cancel: { control: false },
  },
  parameters: {
    docs: {
      description: {
        component:
          "Opens from Update airframe data at the top of an aircraft's page, for Operations, at the aircraft's own edit address. It holds what Operations curate about the airframe: its type, registration, SELCAL, base airport, livery and ETOPS threshold, and saves them at once. An aircraft a SimBrief import added is corrected here before it is confirmed.",
      },
    },
  },
} satisfies Meta<typeof UpdateAirframeDataModal>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Saving: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "N724AN, a 777-300ER based at JFK, flies 180-minute ETOPS. Operations rename its livery and save the rest as it was.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await loadedDialog(canvasElement);
    await expect(dialog.getByRole("textbox", { name: /^Registration/ })).toHaveValue("N724AN");
    await expect(dialog.getByRole("textbox", { name: /^SELCAL/ })).toHaveValue("AB-DG");
    await expect(dialog.getByText("New York JFK")).toBeInTheDocument();
    await expect(dialog.getByText("180 minutes")).toBeInTheDocument();

    const livery = dialog.getByRole("textbox", { name: /^Livery name/ });
    await userEvent.clear(livery);
    await userEvent.type(livery, "Flagship Valor");
    await userEvent.click(dialog.getByRole("button", { name: /^Save/ }));

    await waitFor(() => expect(args.save).toHaveBeenCalledWith({ ...n724anValues, livery: "Flagship Valor" }));
  },
};

export const ChangingTheAirframe: Story = {
  parameters: {
    docs: {
      description: {
        story: "The aircraft is in fact a 777-200ER. Operations pick the right airframe from the list and save.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await loadedDialog(canvasElement);
    await userEvent.click(dialog.getByRole("button", { name: /^Airframe/ }));
    await userEvent.keyboard("777-200");
    await userEvent.click(await within(document.body).findByRole("option", { name: /Boeing 777-200ER/ }));
    await userEvent.click(dialog.getByRole("button", { name: /^Save/ }));

    await waitFor(() => expect(args.save).toHaveBeenCalledWith({ ...n724anValues, type: "B772" }));
  },
};

export const SavingWithTheKeyboard: Story = {
  parameters: {
    docs: { description: { story: "A routine save also takes ⌘↵ (Ctrl↵ off Apple devices) from any field." } },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await loadedDialog(canvasElement);
    await userEvent.click(dialog.getByRole("textbox", { name: /^Registration/ }));
    await userEvent.keyboard("{Meta>}{Enter}{/Meta}");

    await waitFor(() => expect(args.save).toHaveBeenCalledWith(n724anValues));
  },
};

export const SelcalFormat: Story = {
  parameters: {
    docs: {
      description: {
        story: "The SELCAL was typed without its dash, so the form shows the format it needs and nothing is saved.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await loadedDialog(canvasElement);
    const selcal = dialog.getByRole("textbox", { name: /^SELCAL/ });
    await userEvent.clear(selcal);
    await userEvent.type(selcal, "ABDG");
    await userEvent.click(dialog.getByRole("button", { name: /^Save/ }));

    await waitFor(() => expect(dialog.getByText("SELCAL must be in format XX-XX")).toBeVisible());
    await expect(args.save).not.toHaveBeenCalled();
  },
};

export const RegistrationRequired: Story = {
  parameters: {
    docs: { description: { story: "The registration was cleared, so the form says so and nothing is saved." } },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await loadedDialog(canvasElement);
    await userEvent.clear(dialog.getByRole("textbox", { name: /^Registration/ }));
    await userEvent.click(dialog.getByRole("button", { name: /^Save/ }));

    await waitFor(() => expect(dialog.getByText("Registration is required")).toBeVisible());
    await expect(args.save).not.toHaveBeenCalled();
  },
};

export const ImportedWithoutBase: Story = {
  args: { aircraft: n117nn },
  parameters: {
    docs: {
      description: {
        story:
          "N117NN came in through a SimBrief import, which records only its type, registration and a livery named after the operator and the year: no SELCAL, base airport or ETOPS threshold. Saving asks for the base first.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Update airframe data");
    await waitFor(() => expect(dialog.getByText("Airbus A321-200")).toBeInTheDocument());
    await expect(dialog.getByText("Not ETOPS-certified")).toBeInTheDocument();
    await userEvent.click(dialog.getByRole("button", { name: /^Save/ }));

    await waitFor(() => expect(dialog.getByText("Base airport is required")).toBeVisible());
    await expect(args.save).not.toHaveBeenCalled();
  },
};

export const KeepingItAsItIs: Story = {
  parameters: {
    docs: {
      description: { story: "Operations changed their mind: Cancel and Escape both close it without saving." },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await loadedDialog(canvasElement);
    await userEvent.click(dialog.getByRole("button", { name: /^Cancel/ }));
    await userEvent.keyboard("{Escape}");

    await expect(args.cancel).toHaveBeenCalledTimes(2);
    await expect(args.save).not.toHaveBeenCalled();
  },
};
