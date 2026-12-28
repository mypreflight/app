import type { Meta, StoryObj } from "@storybook/react-vite";
import L from "leaflet";
import { useEffect, useRef, useState } from "react";
import { expect, userEvent, waitFor, within } from "storybook/test";
import { CompassButton } from "~/features/airport/components/Map/CompassButton";
import { makeTurnable, turnMap } from "~/shared/lib/mapTurn";

/** An empty map, turned a little, with the compass over it. */
function TurnedMap() {
  const frame = useRef<HTMLDivElement>(null);
  const element = useRef<HTMLDivElement>(null);
  const [map, setMap] = useState<L.Map | null>(null);

  useEffect(() => {
    if (frame.current === null || element.current === null) return;
    const created = L.map(element.current, { center: [52.165, 20.967], zoom: 13, zoomControl: false });
    const release = makeTurnable(created, frame.current);
    turnMap(created, 40);
    setMap(created);

    return () => {
      release();
      created.remove();
    };
  }, []);

  return (
    <div ref={frame} className="relative h-40 w-64 overflow-hidden rounded-xl">
      <div ref={element} className="size-full bg-gray-100 dark:bg-gray-950" />
      <div className="absolute end-3 bottom-3 z-10">
        <CompassButton map={map} />
      </div>
    </div>
  );
}

const meta = {
  title: "Library/Airport briefing/Compass",
  component: CompassButton,
  args: { map: null },
  argTypes: { map: { control: false, description: "The map it turns north up." } },
  parameters: {
    docs: {
      description: {
        component:
          "Shown only while an airport's map is turned. Its needle points north, and a press turns north up again.",
      },
    },
  },
  render: () => <TurnedMap />,
} satisfies Meta<typeof CompassButton>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Turned: Story = {
  play: async ({ canvasElement }) => {
    await expect(await within(canvasElement).findByRole("button", { name: "Turn north up" })).toBeVisible();
  },
};

export const GoneNorthUp: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(await canvas.findByRole("button", { name: "Turn north up" }));
    await waitFor(() => expect(canvas.queryByRole("button", { name: "Turn north up" })).toBeNull());
  },
};
