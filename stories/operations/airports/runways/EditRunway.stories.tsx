import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, waitFor } from "storybook/test";
import { EditRunwayModal } from "~/features/runway/components/EditRunwayModal";
import { LightingType, SurfaceType } from "~/features/runway/model/runway.model";
import { frankfurt, frankfurtRunway } from "../../../fixtures/frankfurt";
import { withApi } from "../../../support/api";
import { openedDialog } from "../../../support/modal";

const saved = fn(async () => frankfurtRunway);
const refused = fn(async () => {
  throw {
    statusCode: 400,
    message: "Bad Request",
    violations: { designator: ["Runway 07C already exists at this airport."] },
  };
});
const unanswered = fn(() => new Promise<never>(() => {}));

const meta = {
  title: "Operations/Airports/Runways/Edit runway",
  component: EditRunwayModal,
  decorators: [withApi({ runwayService: { update: saved } })],
  args: {
    airport: frankfurt,
    runway: frankfurtRunway,
    close: fn(),
  },
  argTypes: {
    airport: { control: false },
    runway: { control: false },
    close: { control: false },
  },
  parameters: {
    docs: {
      description: {
        component:
          "Opens from the edit link beside a runway end on an airport's Runways page, for Operations. It holds the end's designator, its length, width and elevation, its magnetic and true heading, any displaced threshold, its surface and lighting, and the threshold on the map, and saves them all at once.",
      },
    },
  },
} satisfies Meta<typeof EditRunwayModal>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Saving: Story = {
  parameters: {
    docs: {
      description: {
        story: "Operations correct 07C's elevation to 100 m and save. Everything else goes back as it was.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Edit runway 07C");
    await expect(dialog.getByRole("textbox", { name: /Designator/ })).toHaveValue("07C");
    await expect(dialog.getByText("50.0326, 8.53463")).toBeInTheDocument();

    const elevation = dialog.getByRole("spinbutton", { name: /Elevation/ });
    await userEvent.clear(elevation);
    await userEvent.type(elevation, "100");
    await userEvent.click(dialog.getByRole("button", { name: /Save changes/ }));

    await waitFor(() =>
      expect(saved).toHaveBeenCalledWith(frankfurt.id, frankfurtRunway.id, {
        designator: "07C",
        length: 4000,
        width: 60,
        displace: null,
        trueHeading: 70,
        magneticHeading: 72,
        elevation: 100,
        surfaceType: SurfaceType.Asphalt,
        lightingType: LightingType.HIRL,
        coordinates: { latitude: 50.0326, longitude: 8.53463 },
      }),
    );
    await waitFor(() => expect(args.close).toHaveBeenCalled());
  },
};

export const WithoutAWidth: Story = {
  args: { runway: { ...frankfurtRunway, width: null } },
  parameters: {
    docs: {
      description: {
        story: "OpenStreetMap had no width for this runway. The field is empty, and the form saves without one.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const dialog = await openedDialog(canvasElement, "Edit runway 07C");
    await expect(dialog.getByRole("spinbutton", { name: /Width/ })).toHaveValue(null);
    await userEvent.click(dialog.getByRole("button", { name: /Save changes/ }));

    await waitFor(() =>
      expect(saved).toHaveBeenCalledWith(
        frankfurt.id,
        frankfurtRunway.id,
        expect.objectContaining({ designator: "07C", width: null }),
      ),
    );
  },
};

export const SavingWithTheKeyboard: Story = {
  parameters: {
    docs: { description: { story: "A routine save also takes ⌘↵ (Ctrl↵ off Apple devices) from any field." } },
  },
  play: async ({ canvasElement }) => {
    const dialog = await openedDialog(canvasElement, "Edit runway 07C");
    await userEvent.selectOptions(dialog.getByRole("combobox", { name: /Lighting/ }), LightingType.ALS);
    await userEvent.keyboard("{Meta>}{Enter}{/Meta}");

    await waitFor(() =>
      expect(saved).toHaveBeenCalledWith(
        frankfurt.id,
        frankfurtRunway.id,
        expect.objectContaining({ designator: "07C", lightingType: LightingType.ALS }),
      ),
    );
  },
};

export const Invalid: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "The designator isn't a runway number and the heading runs past 359°, so the form says so under each field and nothing is sent.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Edit runway 07C");
    const designator = dialog.getByRole("textbox", { name: /Designator/ });
    await userEvent.clear(designator);
    await userEvent.type(designator, "37");
    const heading = dialog.getByRole("spinbutton", { name: /Magnetic heading/ });
    await userEvent.clear(heading);
    await userEvent.type(heading, "360");
    await userEvent.click(dialog.getByRole("button", { name: /Save changes/ }));

    await waitFor(() => expect(dialog.getByText("Designator must be 01–36 with optional L/C/R suffix")).toBeVisible());
    await expect(dialog.getByText("Must be a whole number between 0 and 359")).toBeVisible();
    await expect(saved).not.toHaveBeenCalled();
    await expect(args.close).not.toHaveBeenCalled();
  },
};

export const Refused: Story = {
  decorators: [withApi({ runwayService: { update: refused } })],
  parameters: {
    docs: {
      description: { story: "The API refused the designator, so the dialog stays open and says why under the field." },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Edit runway 07C");
    await userEvent.click(dialog.getByRole("button", { name: /Save changes/ }));

    await waitFor(() => expect(dialog.getByText("Runway 07C already exists at this airport.")).toBeVisible());
    await expect(refused).toHaveBeenCalled();
    await expect(args.close).not.toHaveBeenCalled();
  },
};

export const WaitingForTheApi: Story = {
  decorators: [withApi({ runwayService: { update: unanswered } })],
  parameters: {
    docs: {
      description: {
        story:
          "The API hasn't answered the save yet, so the button reads Saving… and neither it nor Cancel can be pressed again.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Edit runway 07C");
    await userEvent.click(dialog.getByRole("button", { name: /Save changes/ }));

    await waitFor(() => expect(dialog.getByRole("button", { name: /Saving/ })).toBeDisabled());
    await expect(dialog.getByRole("button", { name: /^Cancel/ })).toBeDisabled();
    await expect(unanswered).toHaveBeenCalledWith(
      frankfurt.id,
      frankfurtRunway.id,
      expect.objectContaining({ designator: "07C" }),
    );
    await expect(args.close).not.toHaveBeenCalled();
  },
};

export const Cancelling: Story = {
  parameters: {
    docs: { description: { story: "Cancel and Escape both close it and leave the runway as it was." } },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Edit runway 07C");
    await userEvent.type(dialog.getByRole("textbox", { name: /Designator/ }), "X");
    await userEvent.click(dialog.getByRole("button", { name: /^Cancel/ }));
    await userEvent.keyboard("{Escape}");

    await expect(args.close).toHaveBeenCalledTimes(2);
    await expect(saved).not.toHaveBeenCalled();
  },
};
