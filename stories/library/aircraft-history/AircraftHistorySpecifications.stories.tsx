import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, within } from "storybook/test";
import { AircraftHistorySpecifications } from "~/features/aircraft/components/History/AircraftHistorySpecifications";
import { n117nn, n724an } from "../../fixtures/fleet";
import { atWidth, CARD_WIDTHS, expectPhonePageFits, onPhonePage } from "../../support/frames";

const meta = {
  title: "Library/Aircraft history/Specifications",
  component: AircraftHistorySpecifications,
  decorators: [atWidth(1096)],
  args: { aircraft: n724an },
  argTypes: {
    aircraft: { description: "The aircraft, as its operator's fleet holds it." },
  },
  parameters: {
    docs: {
      description: {
        component: `
On an aircraft's page under the flights and routes: the type code, cruise speed, service ceiling, wake category,
SELCAL, ETOPS threshold and home base. Only what the fleet records, so nothing reads as a status the app doesn't track.
`,
      },
    },
  },
} satisfies Meta<typeof AircraftHistorySpecifications>;

export default meta;

type Story = StoryObj<typeof meta>;

function factValue(canvasElement: HTMLElement, label: string): Element | null {
  return within(canvasElement).getByText(label, { selector: "dt" }).nextElementSibling;
}

export const LongHaul: Story = {
  parameters: { docs: { description: { story: "An ETOPS-certified widebody with a home base." } } },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("heading", { name: "Specifications" })).toBeVisible();
    await expect(factValue(canvasElement, "Type code")).toHaveTextContent("B77W");
    await expect(factValue(canvasElement, "Cruise speed")).toHaveTextContent("Mach 0.84");
    await expect(factValue(canvasElement, "Wake category")).toHaveTextContent("Heavy");
    await expect(factValue(canvasElement, "SELCAL")).toHaveTextContent("AB-DG");
    await expect(factValue(canvasElement, "ETOPS")).toHaveTextContent("180 min");
    await expect(factValue(canvasElement, "Base")).toHaveTextContent(/^JFK/);
  },
};

export const NoBaseNoEtops: Story = {
  args: { aircraft: n117nn },
  parameters: {
    docs: { description: { story: "A narrowbody with no SELCAL, no ETOPS certification and no home base." } },
  },
  play: async ({ canvasElement }) => {
    await expect(factValue(canvasElement, "SELCAL")).toHaveTextContent("–");
    await expect(factValue(canvasElement, "ETOPS")).toHaveTextContent("Not certified");
    await expect(factValue(canvasElement, "Base")).toHaveTextContent("None assigned");
  },
};

export const OnAPhone: Story = {
  decorators: [onPhonePage(CARD_WIDTHS.phone)],
  parameters: { docs: { description: { story: "On a phone the facts stand two by two, the base across both." } } },
  play: async ({ canvasElement }) => {
    await expect(factValue(canvasElement, "Type code")).toHaveTextContent("B77W");
    await expectPhonePageFits(canvasElement);
  },
};
