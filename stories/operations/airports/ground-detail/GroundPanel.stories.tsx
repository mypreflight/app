import type { Meta, StoryObj } from "@storybook/react-vite";
import React from "react";
import { expect, fn, userEvent, waitFor, within } from "storybook/test";
import { OsmPullFailureReason, OsmPullStatus } from "~/features/airport/model/airport.model";
import { GroundDetailPanel } from "~/features/ground-detail/components/GroundDetailPanel";
import type { GroundDetailService } from "~/features/ground-detail/service";
import { correctedWarsaw, groundPull, movedWindsock, warsaw } from "../../../fixtures/groundDetail";
import { withApi } from "../../../support/api";

const fetchByAirport = fn<GroundDetailService["fetchByAirport"]>();
const fetchPull = fn<GroundDetailService["fetchPull"]>();
const startPull = fn<GroundDetailService["startPull"]>();
const correct = fn<GroundDetailService["correct"]>();
const removeCorrection = fn<GroundDetailService["removeCorrection"]>();

const meta = {
  title: "Operations/Airports/Ground detail/Ground panel",
  component: GroundDetailPanel,
  decorators: [withApi({ groundDetailService: { fetchByAirport, fetchPull, startPull, correct, removeCorrection } })],
  beforeEach: () => {
    fetchByAirport.mockReset().mockResolvedValue(correctedWarsaw);
    fetchPull.mockReset().mockResolvedValue(groundPull());
    startPull
      .mockReset()
      .mockResolvedValue(groundPull({ status: OsmPullStatus.Pulling, elapsedSeconds: 0, attempt: 1 }));
    correct.mockReset().mockResolvedValue(undefined);
    removeCorrection.mockReset().mockResolvedValue(undefined);
  },
  args: { airport: warsaw, runways: [], terminals: [] },
  parameters: {
    docs: {
      description: {
        component:
          "The Ground detail tab of an airport's page, for Operations: every element OpenStreetMap holds beyond the runways, terminals, stands and gates, each of which can be moved by hand.",
      },
    },
  },
} satisfies Meta<typeof GroundDetailPanel>;

export default meta;

type Story = StoryObj<typeof meta>;

export const MovingATaxiway: Story = {
  parameters: { docs: { description: { story: "A taxiway is picked from the list, nudged 10 m east and saved." } } },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(await canvas.findByText("Pick an element on the map or in the list to move it.")).toBeVisible();
    await userEvent.click((await canvas.findAllByRole("button", { name: /Taxiway A8/ }))[0]);
    await expect(canvas.queryByText(/Pick an element/)).toBeNull();
    canvas.getByRole("button", { name: "Move Taxiway A8" }).focus();
    await userEvent.keyboard("{Shift>}{ArrowRight}{/Shift}");
    await expect(canvas.getByText("10.0 m east of OpenStreetMap's")).toBeVisible();
    await expect(canvas.getByRole("combobox", { name: "Kind of element" })).toBeDisabled();

    await userEvent.click(canvas.getByRole("button", { name: "Save position" }));
    await waitFor(() => expect(correct).toHaveBeenCalledOnce());
    const [airportId, section, elementId] = correct.mock.calls[0];
    await expect([airportId, section, elementId]).toEqual([warsaw.id, "taxiways", "way/4887042"]);
    await waitFor(() => expect(fetchByAirport).toHaveBeenCalledTimes(2));
  },
};

export const PuttingBack: Story = {
  parameters: {
    docs: { description: { story: "An element moved earlier goes back where OpenStreetMap has it, once saved." } },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await userEvent.selectOptions(await canvas.findByRole("combobox", { name: "Kind of element" }), "Moved by hand");
    await userEvent.click(canvas.getByRole("button", { name: /Windsock/ }));
    await userEvent.click(canvas.getByRole("button", { name: "Put back" }));
    await expect(removeCorrection).not.toHaveBeenCalled();

    await userEvent.click(canvas.getByRole("button", { name: "Save position" }));
    await waitFor(() => expect(removeCorrection).toHaveBeenCalledWith(warsaw.id, movedWindsock.id));
    await expect(correct).not.toHaveBeenCalled();
  },
};

export const Filtered: Story = {
  parameters: { docs: { description: { story: "The list and the map follow the filter." } } },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await userEvent.type(await canvas.findByPlaceholderText("Filter by name"), "nothing like this");
    await userEvent.click(await canvas.findByRole("button", { name: "Clear filter" }));
    await expect((await canvas.findAllByRole("button", { name: /Taxiway/ })).length).toBeGreaterThan(1);
  },
};

export const NoneOfAKind: Story = {
  parameters: { docs: { description: { story: "OpenStreetMap maps no jet bridge at Warsaw." } } },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await userEvent.selectOptions(await canvas.findByRole("combobox", { name: "Kind of element" }), "Jet bridges");
    await expect(canvas.getByText("OpenStreetMap maps none at this airport.")).toBeVisible();
  },
};

export const NeverRead: Story = {
  beforeEach: () => {
    fetchPull.mockResolvedValue(groundPull({ stored: null }));
  },
  parameters: { docs: { description: { story: "Nothing was read for the airport yet, and the first read fails." } } },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    startPull.mockResolvedValue(
      groundPull({
        status: OsmPullStatus.Failed,
        stored: null,
        attempt: 1,
        failure: { reason: OsmPullFailureReason.AerodromeNotFound, message: "No aerodrome." },
      }),
    );

    await userEvent.click(await canvas.findByRole("button", { name: "Read OpenStreetMap" }));
    await expect(await canvas.findByRole("alert")).toHaveTextContent("OpenStreetMap holds no aerodrome under EPWA.");
    await expect(fetchByAirport).not.toHaveBeenCalled();
  },
};

export const LoadFailed: Story = {
  beforeEach: () => {
    fetchPull.mockRejectedValueOnce(new Error("offline"));
  },
  parameters: { docs: { description: { story: "The API did not answer, and answers on the second try." } } },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await userEvent.click(await canvas.findByRole("button", { name: "Try again" }));
    await expect(await canvas.findByRole("combobox", { name: "Kind of element" })).toBeVisible();
  },
};
