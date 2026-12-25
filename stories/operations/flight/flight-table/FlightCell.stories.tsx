import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect } from "storybook/test";
import type { FlightListLinks } from "~/features/flight/components/List/FlightListLinks";
import { FlightCell } from "~/features/flight/components/Table/Cell/FlightCell";
import { FlightServiceType, FlightStatus } from "~/features/flight/model/flight.model";
import { flightFixture } from "../../../fixtures/flights";
import { atWidth, onCard } from "../../../support/frames";

const links: FlightListLinks = {
  flight: ({ id }) => `/flights/${id}/overview`,
  aircraft: ({ aircraft }) => `/aircraft/${aircraft.id}`,
  operator: ({ operator }) => `/operators/${operator.id}`,
  airport: (id) => `/airports/${id}`,
};

const meta = {
  title: "Operations/Flight/Flight table/Flight",
  component: FlightCell,
  decorators: [atWidth(240), onCard],
  args: { flight: flightFixture(), links },
  argTypes: { flight: { control: false }, links: { control: false } },
  parameters: {
    docs: {
      description: {
        component:
          "The flight number over the registration and type, beside the airline's fin. Each opens its own page, and a cargo flight carries a parcel.",
      },
    },
  },
} satisfies Meta<typeof FlightCell>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Passenger: Story = {
  play: async ({ args, canvas }) => {
    await expect(canvas.getByRole("link", { name: args.flight.flightNumber })).toHaveAttribute(
      "href",
      `/flights/${args.flight.id}/overview`,
    );
    await expect(canvas.queryByLabelText("Cargo")).toBeNull();
  },
};

export const Cargo: Story = {
  args: { flight: flightFixture({ serviceType: FlightServiceType.Cargo, status: FlightStatus.Ready }) },
  play: async ({ canvas }) => {
    await expect(canvas.getByLabelText("Cargo")).toBeVisible();
  },
};
