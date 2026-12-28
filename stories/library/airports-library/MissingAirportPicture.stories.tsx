import type { Meta, StoryObj } from "@storybook/react-vite";
import { MissingAirportPicture } from "~/features/airport/components/Library/MissingAirportPicture";

const meta = {
  title: "Library/Airports library/Missing airport picture",
  component: MissingAirportPicture,
  parameters: { docs: { description: { component: "Stands over a search that found no airport." } } },
} satisfies Meta<typeof MissingAirportPicture>;

export default meta;
type Story = StoryObj<typeof meta>;

/** A folded map with a question mark where the airport should be. */
export const Default: Story = {};
