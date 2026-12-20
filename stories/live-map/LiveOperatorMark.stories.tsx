import type { Decorator, Meta, StoryObj } from "@storybook/react-vite";
import { expect, within } from "storybook/test";
import { LiveOperatorMark } from "~/features/live-map/components/Panel/LiveOperatorMark";
import { operatorFinUrl } from "~/features/operator/components/OperatorFin";
import { LIVE_FLIGHTS } from "../fixtures/liveMap";
import { lufthansa } from "../fixtures/operators";

const [american] = LIVE_FLIGHTS;

const inMarkSlot: Decorator = (Story) => (
  <div className="flex size-9 items-center justify-center">
    <Story />
  </div>
);

const meta = {
  title: "Live map/Operator mark",
  component: LiveOperatorMark,
  decorators: [inMarkSlot],
  args: {
    operator: american.operator,
    alt: "American Airlines",
  },
  argTypes: { operator: { control: false } },
  parameters: {
    docs: {
      description: {
        component:
          "How the live map marks an airline in the panel's rows and the summary: its tail fin when the app has one, else the logo the API sends, else its IATA code.",
      },
    },
  },
} satisfies Meta<typeof LiveOperatorMark>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Fin: Story = {
  parameters: { docs: { description: { story: "An airline the app has a tail fin for." } } },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("img", { name: "American Airlines" })).toHaveAttribute("src", operatorFinUrl("AAL"));
  },
};

export const Logo: Story = {
  args: {
    operator: { icaoCode: "XLH", iataCode: "XH", shortName: "Lufthansa Regional", logoUrl: lufthansa.logoUrl },
    alt: "Lufthansa Regional",
  },
  parameters: {
    docs: { description: { story: "An airline without a tail fin whose operator record carries a logo." } },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("img", { name: "Lufthansa Regional" })).toHaveAttribute("src", lufthansa.logoUrl);
  },
};

export const Code: Story = {
  args: {
    operator: { icaoCode: "XMP", iataCode: "XP", shortName: "Example Air", logoUrl: null },
    alt: "Example Air",
  },
  parameters: {
    docs: { description: { story: "An airline with neither a tail fin nor a logo: its IATA code stands in." } },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.queryByRole("img")).toBeNull();
    await expect(canvas.getByText("XP")).toBeVisible();
  },
};
