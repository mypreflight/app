import type { Meta, StoryObj } from "@storybook/react-vite";
import { Button } from "flowbite-react";
import type { Map as LeafletMap } from "leaflet";
import React, { useRef, useState } from "react";
import { MapContainer } from "react-leaflet";
import { expect, userEvent, waitFor } from "storybook/test";
import { MapTileLayer } from "~/features/flight/components/Map/Element/MapTileLayer";

const FRAMES_AFTER_CLOSING = 3;

function ClosableMap() {
  const mapRef = useRef<LeafletMap | null>(null);
  const [isOpen, setIsOpen] = useState(true);

  const resizeAndClose = () => {
    mapRef.current?.fire("resize");
    setIsOpen(false);
  };

  return (
    <div className="flex h-96 flex-col items-start gap-3">
      <Button color="light" onClick={resizeAndClose}>
        Resize and close
      </Button>
      {isOpen && (
        <MapContainer
          ref={mapRef}
          center={[50.03, 8.57]}
          zoom={11}
          attributionControl={false}
          className="w-full flex-1"
        >
          <MapTileLayer />
        </MapContainer>
      )}
    </div>
  );
}

function nextFrame(): Promise<number> {
  return new Promise((resolve) => requestAnimationFrame(resolve));
}

const meta = {
  title: "Shared/Map basemap",
  component: MapTileLayer,
  render: () => <ClosableMap />,
  parameters: {
    docs: {
      description: {
        component:
          "The basemap under every flat map, light or dark with the app. A map can close at any moment, also right after it was resized or zoomed, and the basemap then drops the drawing it had left for the next frame.",
      },
    },
  },
} satisfies Meta<typeof MapTileLayer>;

export default meta;

type Story = StoryObj<typeof meta>;

export const ClosedRightAfterAResize: Story = {
  play: async ({ canvas, canvasElement }) => {
    const errors: string[] = [];
    const onError = ({ message }: ErrorEvent) => errors.push(message);

    await waitFor(() => expect(canvasElement.querySelector(".leaflet-gl-layer canvas")).not.toBeNull(), {
      timeout: 10_000,
    });

    window.addEventListener("error", onError);
    await userEvent.click(canvas.getByRole("button", { name: "Resize and close" }));
    for (let frame = 0; frame < FRAMES_AFTER_CLOSING; frame += 1) await nextFrame();
    window.removeEventListener("error", onError);

    await expect(canvasElement.querySelector(".leaflet-container")).toBeNull();
    await expect(errors).toEqual([]);
  },
};
