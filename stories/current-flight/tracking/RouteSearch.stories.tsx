import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, fn, userEvent, within } from "storybook/test";
import { RouteSearch } from "~/features/flight/components/Dashboard/Tracking/Map/RouteSearch";
import { natAirports, natBriefing } from "../../fixtures/briefing";
import { crossingFixes, etopsAirports } from "../../fixtures/trackingViews";
import { atWidth } from "../../support/frames";

const [first, second] = etopsAirports;

const meta = {
  title: "Current flight/Tracking/Route search",
  component: RouteSearch,
  decorators: [
    (Story) => (
      <div className="h-96">
        <Story />
      </div>
    ),
    atWidth(352),
  ],
  render: (args) => {
    const [openId, setOpenId] = useState<string | null>(args.openAirport?.id ?? null);

    return (
      <RouteSearch
        {...args}
        openAirport={args.airports.find(({ id }) => id === openId) ?? null}
        onOpenAirport={(airportId) => {
          setOpenId(airportId);
          args.onOpenAirport(airportId);
        }}
      />
    );
  },
  args: {
    etopsAirports,
    airports: [...natAirports.values()],
    fixes: natBriefing.route.fixes,
    tracks: natBriefing.oceanicCrossing.tracks,
    openAirport: null,
    onOpenAirport: fn(),
    onShowFix: fn(),
    onShowTrack: fn(),
  },
  parameters: {
    docs: {
      description: {
        component:
          "The search on the Oceanic map: any airport, a waypoint of the route or an oceanic track. The ETOPS airports hang under it in the same card, each one press away, so a pilot moves between them without typing.",
      },
    },
  },
} satisfies Meta<typeof RouteSearch>;

export default meta;

type Story = StoryObj<typeof meta>;

export const BetweenTheEtopsAirports: Story = {
  play: async ({ canvasElement, args }) => {
    const airports = within(within(canvasElement).getByRole("region", { name: "ETOPS airports" }));
    await userEvent.click(airports.getByRole("button", { name: first.icaoCode }));
    await expect(args.onOpenAirport).toHaveBeenLastCalledWith(first.id);
    await userEvent.click(airports.getByRole("button", { name: second.icaoCode }));
    await expect(airports.getByRole("button", { name: second.icaoCode })).toHaveAttribute("aria-pressed", "true");
    await userEvent.click(airports.getByRole("button", { name: second.icaoCode }));
    await expect(args.onOpenAirport).toHaveBeenLastCalledWith(null);
  },
};

export const FindingAWaypoint: Story = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await userEvent.type(canvas.getByRole("textbox"), crossingFixes[0].ident);
    await userEvent.keyboard("{Enter}");
    await expect(args.onShowFix).toHaveBeenCalledWith(expect.objectContaining({ ident: crossingFixes[0].ident }));
  },
};

export const NothingFound: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.type(canvas.getByRole("textbox"), "zzzz");
    await expect(canvas.getByText("Nothing here is called “zzzz”.")).toBeVisible();
  },
};
