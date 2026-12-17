import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, waitFor, within } from "storybook/test";
import { CreateRunwayModal } from "~/features/runway/components/CreateRunwayModal";
import { LightingType, SurfaceType } from "~/features/runway/model/runway.model";
import { frankfurt, frankfurtRunway } from "../../../fixtures/frankfurt";
import { withApi } from "../../../support/api";
import { openedDialog, pressConfirmShortcut } from "../../../support/modal";

type Dialog = Awaited<ReturnType<typeof openedDialog>>;

const created = fn(async () => ({ ...frankfurtRunway, id: "c7e1a9b3-5d2f-4a86-9b0e-3f4d6a8c2e15", designator: "36" }));
const refused = fn(async () => {
  throw {
    statusCode: 400,
    message: "Bad Request",
    violations: { designator: ["Runway 36 already exists at this airport."] },
  };
});
const unanswered = fn(() => new Promise<never>(() => {}));

async function fillRunway36(dialog: Dialog) {
  await userEvent.type(dialog.getByRole("textbox", { name: /Designator/ }), "36");
  await userEvent.type(dialog.getByRole("spinbutton", { name: /Length/ }), "4000");
  await userEvent.type(dialog.getByRole("spinbutton", { name: /Width/ }), "45");
  await userEvent.type(dialog.getByRole("spinbutton", { name: /Magnetic heading/ }), "3");
}

async function pickThresholdAtTheMapCentre(canvasElement: HTMLElement) {
  const dialog = within(canvasElement.ownerDocument.body).getByRole("dialog", { name: "Add runway" });
  const map = dialog.querySelector<HTMLElement>(".leaflet-container");
  if (map === null) {
    throw new Error("The threshold map is missing.");
  }

  const box = map.getBoundingClientRect();
  await userEvent.pointer({
    keys: "[MouseLeft]",
    target: map,
    coords: { clientX: box.left + box.width / 2, clientY: box.top + box.height / 2 },
  });
}

const meta = {
  title: "Operations/Airports/Runways/Add runway",
  component: CreateRunwayModal,
  decorators: [withApi({ runwayService: { createNew: created } })],
  args: {
    airport: frankfurt,
    close: fn(),
  },
  argTypes: {
    airport: { control: false },
    close: { control: false },
  },
  parameters: {
    docs: {
      description: {
        component:
          "Opens from Add runway on an airport's Runways page, for Operations. Each runway end is its own record: a designator, its length and width, its magnetic heading, surface and lighting, and its threshold, picked by clicking the map, which opens over the airport. Elevation, true heading and a displaced threshold are optional.",
      },
    },
  },
} satisfies Meta<typeof CreateRunwayModal>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Creating: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "Operations add runway 36, 4,000 m by 45 m on a concrete surface, and click the map to put its threshold down.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Add runway");
    await expect(dialog.getByText("no point — click the map")).toBeInTheDocument();

    await fillRunway36(dialog);
    await userEvent.selectOptions(dialog.getByRole("combobox", { name: /Surface/ }), SurfaceType.Concrete);
    await pickThresholdAtTheMapCentre(canvasElement);
    await waitFor(() => expect(dialog.queryByText("no point — click the map")).not.toBeInTheDocument());
    await userEvent.click(dialog.getByRole("button", { name: /Create runway/ }));

    await waitFor(() =>
      expect(created).toHaveBeenCalledWith(frankfurt.id, {
        designator: "36",
        length: 4000,
        width: 45,
        displace: null,
        trueHeading: null,
        magneticHeading: 3,
        elevation: null,
        surfaceType: SurfaceType.Concrete,
        lightingType: LightingType.Unknown,
        coordinates: {
          latitude: expect.closeTo(frankfurt.location.latitude, 2),
          longitude: expect.closeTo(frankfurt.location.longitude, 2),
        },
      }),
    );
    await waitFor(() => expect(args.close).toHaveBeenCalled());
  },
};

export const CreatingWithTheKeyboard: Story = {
  parameters: {
    docs: {
      description: { story: "A routine create also takes ⌘↵ (Ctrl↵ off Apple devices)." },
    },
  },
  play: async ({ canvasElement }) => {
    const dialog = await openedDialog(canvasElement, "Add runway");
    await fillRunway36(dialog);
    await pickThresholdAtTheMapCentre(canvasElement);
    await waitFor(() => expect(dialog.queryByText("no point — click the map")).not.toBeInTheDocument());
    await pressConfirmShortcut(canvasElement);

    await waitFor(() =>
      expect(created).toHaveBeenCalledWith(
        frankfurt.id,
        expect.objectContaining({ designator: "36", length: 4000, width: 45, magneticHeading: 3 }),
      ),
    );
  },
};

export const RequiredFields: Story = {
  parameters: {
    docs: {
      description: {
        story: "Create was pressed on an empty form, so each required field says so and nothing is sent.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Add runway");
    await userEvent.click(dialog.getByRole("button", { name: /Create runway/ }));

    await waitFor(() => expect(dialog.getByText("Designator is required")).toBeVisible());
    await expect(dialog.getByText("Length is required")).toBeVisible();
    await expect(dialog.getByText("Width is required")).toBeVisible();
    await expect(dialog.getByText("Magnetic heading is required")).toBeVisible();
    await expect(dialog.getByText("Pick the threshold on the map")).toBeVisible();
    await expect(dialog.getByRole("textbox", { name: /Designator/ })).toHaveFocus();
    await expect(created).not.toHaveBeenCalled();
    await expect(args.close).not.toHaveBeenCalled();
  },
};

export const NoThreshold: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "Runway 36 is filled in but its threshold was never put down on the map, so the map says to pick it and nothing is sent.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Add runway");
    await fillRunway36(dialog);
    await userEvent.click(dialog.getByRole("button", { name: /Create runway/ }));

    await waitFor(() => expect(dialog.getByText("Pick the threshold on the map")).toBeVisible());
    await expect(dialog.getByText("no point — click the map")).toBeVisible();
    await expect(created).not.toHaveBeenCalled();
    await expect(args.close).not.toHaveBeenCalled();

    await pickThresholdAtTheMapCentre(canvasElement);

    await waitFor(() => expect(dialog.queryByText("Pick the threshold on the map")).not.toBeInTheDocument());
  },
};

export const Refused: Story = {
  decorators: [withApi({ runwayService: { createNew: refused } })],
  parameters: {
    docs: {
      description: {
        story: "Frankfurt already has a runway 36, so the API refuses and the dialog says why under the designator.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Add runway");
    await fillRunway36(dialog);
    await pickThresholdAtTheMapCentre(canvasElement);
    await userEvent.click(dialog.getByRole("button", { name: /Create runway/ }));

    await waitFor(() => expect(dialog.getByText("Runway 36 already exists at this airport.")).toBeVisible());
    await expect(refused).toHaveBeenCalled();
    await expect(args.close).not.toHaveBeenCalled();
  },
};

export const WaitingForTheApi: Story = {
  decorators: [withApi({ runwayService: { createNew: unanswered } })],
  parameters: {
    docs: {
      description: {
        story:
          "The API hasn't answered yet, so the button reads Saving… and neither it nor Cancel can be pressed again.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Add runway");
    await fillRunway36(dialog);
    await pickThresholdAtTheMapCentre(canvasElement);
    await userEvent.click(dialog.getByRole("button", { name: /Create runway/ }));

    await waitFor(() => expect(dialog.getByRole("button", { name: /Saving/ })).toBeDisabled());
    await expect(dialog.getByRole("button", { name: /^Cancel/ })).toBeDisabled();
    await expect(unanswered).toHaveBeenCalledWith(frankfurt.id, expect.objectContaining({ designator: "36" }));
    await expect(args.close).not.toHaveBeenCalled();
  },
};

export const Cancelling: Story = {
  parameters: {
    docs: { description: { story: "Cancel and Escape both close it without creating anything." } },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Add runway");
    await userEvent.type(dialog.getByRole("textbox", { name: /Designator/ }), "36");
    await userEvent.click(dialog.getByRole("button", { name: /^Cancel/ }));
    await userEvent.keyboard("{Escape}");

    await expect(args.close).toHaveBeenCalledTimes(2);
    await expect(created).not.toHaveBeenCalled();
  },
};
