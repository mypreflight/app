import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect } from "storybook/test";
import { AirportDiagramPlate } from "~/features/airport/components/Library/AirportDiagramPlate";
import { DiagramSize } from "~/features/airport/model/airportDiagram.model";
import { grassStrip, kennedy, orly, runwayWithoutWidth, singleEndedRunway } from "../../fixtures/airportsLibrary";

const meta = {
  title: "Library/Airports library/Airport diagram",
  component: AirportDiagramPlate,
  args: {
    shape: kennedy.shape,
    runways: kennedy.runways,
    size: DiagramSize.Card,
    className: "h-[150px] w-[220px] rounded-xl",
  },
  argTypes: {
    shape: { control: false, description: "The airport's boundary, drawn as the field." },
    runways: { control: false, description: "The airport's runways; each pair of ends is drawn as one strip." },
    size: { control: "select", options: Object.values(DiagramSize), description: "Where the drawing sits." },
  },
  parameters: {
    docs: {
      description: {
        component: `
A small drawing of an airport: the boundary as a pale field and each runway as a blue strip, turned to its true
heading and drawn to scale against the boundary. Concrete is a lighter blue than asphalt, and grass or gravel is only
an outline. At card and tile size a paved runway carries its threshold bars, displaced threshold, aiming points and
centreline wherever they fit; at row and badge size only the surfaces are drawn. With neither a boundary nor a
runway the plate is a dashed outline.
`,
      },
    },
  },
} satisfies Meta<typeof AirportDiagramPlate>;

export default meta;

type Story = StoryObj<typeof meta>;

function drawing(canvasElement: HTMLElement): SVGSVGElement | null {
  return canvasElement.querySelector("svg");
}

export const Card: Story = {
  parameters: {
    docs: { description: { story: "A departure or arrival card on the library: JFK with its runway markings." } },
  },
  play: async ({ canvasElement }) => {
    const svg = drawing(canvasElement);
    await expect(svg?.getAttribute("viewBox")).toBe("0 0 220 150");
    await expect(svg?.querySelector(".airport-diagram-asphalt")?.getAttribute("d")).not.toBe("");
    await expect(svg?.querySelector(".airport-diagram-concrete")?.getAttribute("d")).not.toBe("");
    await expect(svg?.querySelector(".airport-diagram-paint")?.getAttribute("d")).not.toBe("");
  },
};

export const Tile: Story = {
  args: { size: DiagramSize.Tile, className: "h-30 w-60 rounded-xl" },
  parameters: { docs: { description: { story: "A pinned airport's tile." } } },
  play: async ({ canvasElement }) => {
    await expect(drawing(canvasElement)?.getAttribute("viewBox")).toBe("0 0 240 120");
  },
};

export const Badge: Story = {
  args: { size: DiagramSize.Badge, className: "size-12 rounded-[10px]" },
  parameters: { docs: { description: { story: "An alternate's card: the surfaces only, without markings." } } },
  play: async ({ canvasElement }) => {
    const svg = drawing(canvasElement);
    await expect(svg?.querySelector(".airport-diagram-asphalt")?.getAttribute("d")).not.toBe("");
    await expect(svg?.querySelector(".airport-diagram-paint")?.getAttribute("d")).toBe("");
  },
};

export const Row: Story = {
  args: { size: DiagramSize.Row, className: "size-10 rounded-lg" },
  parameters: { docs: { description: { story: "A row of the nearest airports." } } },
  play: async ({ canvasElement }) => {
    await expect(drawing(canvasElement)?.getAttribute("viewBox")).toBe("0 0 38 38");
  },
};

export const BoundaryOnly: Story = {
  args: { runways: [] },
  parameters: {
    docs: {
      description: {
        story: "An airport without runways on record, and every search match, which loads no runways: the field alone.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const svg = drawing(canvasElement);
    await expect(svg?.querySelector(".airport-diagram-field")?.getAttribute("d")).not.toBe("");
    await expect(svg?.querySelector(".airport-diagram-asphalt")?.getAttribute("d")).toBe("");
  },
};

export const GrassStrip: Story = {
  args: { runways: grassStrip },
  parameters: { docs: { description: { story: "A grass runway: an outline, never marked." } } },
  play: async ({ canvasElement }) => {
    const svg = drawing(canvasElement);
    await expect(svg?.querySelector(".airport-diagram-unpaved")?.getAttribute("d")).not.toBe("");
    await expect(svg?.querySelector(".airport-diagram-paint")?.getAttribute("d")).toBe("");
  },
};

export const WithoutWidth: Story = {
  args: { runways: runwayWithoutWidth },
  parameters: { docs: { description: { story: "A runway recorded without a width is drawn 45 m wide." } } },
  play: async ({ canvasElement }) => {
    await expect(drawing(canvasElement)?.querySelector(".airport-diagram-asphalt")?.getAttribute("d")).not.toBe("");
  },
};

export const SingleEnded: Story = {
  args: { runways: singleEndedRunway },
  parameters: {
    docs: {
      description: {
        story: "A runway with one end on record: the far end comes from its heading and length.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    await expect(drawing(canvasElement)?.querySelector(".airport-diagram-asphalt")?.getAttribute("d")).not.toBe("");
  },
};

export const NothingToDraw: Story = {
  args: { shape: orly.shape, runways: orly.runways },
  parameters: {
    docs: { description: { story: "An airport with neither a boundary nor runways on record: a dashed plate." } },
  },
  play: async ({ canvasElement }) => {
    await expect(drawing(canvasElement)).toBeNull();
    await expect(canvasElement.querySelector(".airport-diagram")).toHaveAttribute("data-empty");
  },
};
