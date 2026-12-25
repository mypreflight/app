import type { Meta, StoryObj } from "@storybook/react-vite";
import React from "react";
import { expect, fn, userEvent, within } from "storybook/test";
import { AirportDiagramPlate } from "~/features/airport/components/Library/AirportDiagramPlate";
import { AirportListRow } from "~/features/airport/components/Library/AirportListRow";
import { LIBRARY_ROW_DIAGRAM } from "~/features/airport/components/Library/libraryLayout";
import { DiagramSize } from "~/features/airport/model/airportDiagram.model";
import type { NearestAirport } from "~/features/airport/model/nearestAirport.model";
import { kennedy, philadelphia } from "../../fixtures/airportsLibrary";
import { atWidth, CARD_WIDTHS } from "../../support/frames";

function plateOf({ shape, runways }: Pick<NearestAirport, "shape" | "runways">) {
  return <AirportDiagramPlate shape={shape} runways={runways} size={DiagramSize.Row} className={LIBRARY_ROW_DIAGRAM} />;
}

const meta = {
  title: "Library/Airports library/Airport row",
  component: AirportListRow,
  decorators: [
    (Story) => (
      <ul className="overflow-hidden rounded-xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900">
        <Story />
      </ul>
    ),
    atWidth(CARD_WIDTHS.desktop),
  ],
  args: {
    airport: philadelphia,
    diagram: plateOf(philadelphia),
    here: false,
    distanceNm: philadelphia.distanceNm,
    query: "",
    now: new Date(),
    pinned: false,
    onTogglePin: fn(),
  },
  argTypes: {
    airport: { control: false, description: "The airport the row opens." },
    diagram: { control: false, description: "Its drawing; a search match draws only the outline, read by itself." },
    here: { description: "Whether the pilot is at this airport, which reads as Here instead of a distance." },
    distanceNm: { description: "How far it is from the pilot, in nautical miles; nothing while that is unknown." },
    query: { description: "The search, whose match is highlighted in the codes, name and city." },
    now: { control: false, description: "The time the local time is read at." },
    pinned: { description: "Whether the airport is pinned." },
    onTogglePin: { description: "Called when the pin is pressed." },
  },
  parameters: {
    docs: {
      description: {
        component: `
One airport in the Nearest airports list or the search matches. The whole row opens the airport; the pin at its end
is the one control inside it. A small plate draws the airport, then the IATA code over the ICAO code, the name over
the flag, city and country, the local time and the distance. On a phone the plate and the local time give way.
`,
      },
    },
  },
} satisfies Meta<typeof AirportListRow>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Nearby: Story = {
  parameters: { docs: { description: { story: "An airport in the Nearest airports list." } } },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const link = canvas.getByRole("link");
    await expect(link).toHaveAttribute("href", `/airports-library/${philadelphia.id}`);
    await expect(link).toHaveTextContent("PHL");
    await expect(link).toHaveTextContent("KPHL");
    await expect(link).toHaveTextContent(`${philadelphia.distanceNm}nm`);
    await userEvent.click(canvas.getByRole("button", { name: "Pin PHL" }));
    await expect(args.onTogglePin).toHaveBeenCalledOnce();
  },
};

export const Here: Story = {
  args: { airport: kennedy, diagram: plateOf(kennedy), here: true, distanceNm: 0, pinned: true },
  parameters: { docs: { description: { story: "The airport the pilot is at, pinned." } } },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("link")).toHaveTextContent("Here");
    await expect(canvas.getByRole("button", { name: "Unpin JFK" })).toHaveAttribute("aria-pressed", "true");
  },
};

export const SearchMatch: Story = {
  args: { airport: kennedy, diagram: plateOf({ shape: kennedy.shape, runways: [] }), query: "york", distanceNm: null },
  parameters: {
    docs: {
      description: {
        story:
          "A search match: the matched text is highlighted, and with the pilot's place unknown there is no distance.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelector("mark")).toHaveTextContent("York");
    await expect(within(canvasElement).getByRole("link")).not.toHaveTextContent("nm");
  },
};

export const OnAPhone: Story = {
  decorators: [atWidth(CARD_WIDTHS.phone)],
  parameters: { docs: { description: { story: "On a phone: the plate and the local time give way." } } },
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelector(".airport-diagram")).not.toBeVisible();
  },
};
