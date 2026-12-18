import type { Decorator, Meta, StoryObj } from "@storybook/react-vite";
import React from "react";
import { expect, within } from "storybook/test";
import { PostcardBack } from "~/features/postcard/components/PostcardBack";
import { capeTownPostcard, copenhagenPostcard, homeBasePostcard } from "../../fixtures/postcards";

const onCard: Decorator = (Story, { parameters }) => (
  <div className="relative" style={{ width: parameters.cardWidth ?? 300, aspectRatio: "3 / 4" }}>
    <div className="postcard-face">
      <Story />
    </div>
  </div>
);

const meta = {
  title: "Home/Postcards/Postcard back",
  component: PostcardBack,
  decorators: [onCard],
  args: {
    postcard: copenhagenPostcard(true),
    number: 66,
    total: 167,
  },
  argTypes: {
    postcard: { control: false, description: "The postcard whose back this is." },
    number: { description: "Its place in the collection." },
    total: { description: "How many postcards exist." },
    postmarkRef: { control: false, description: "The postmark, for the ceremony to strike it." },
  },
  parameters: {
    docs: {
      description: {
        component: `
The back of a postcard, as the envelope ceremony shows it before turning to the art and as Turn over shows it on the
Postcards page: "Greetings from" the city and country, a perforated stamp holding the art, a postmark with the city on
its arc, the airport's ICAO code on its lower arc and the day it arrived, a round date stamp over the address side for every later landing in the city (the API
sends the first and up to seven of the latest), the message on the left of the divider with the first landing in the city (airport and
flight) and how many times the pilot has landed there, address lines on the right, and its number in the collection. It fills the card it sits on and steps up its type once the card is 360px wide.
`,
      },
    },
  },
} satisfies Meta<typeof PostcardBack>;

export default meta;

type Story = StoryObj<typeof meta>;

export const InTheCeremony: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "At the ceremony's 300px card. The ceremony itself strikes only the earning postmark and hides the date stamps of later landings, which the Postcards page shows.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const back = within(canvasElement);

    await expect(back.getByText("Greetings from")).toBeInTheDocument();
    await expect(back.getByText("Your first visit to Copenhagen. A new city for your collection.")).toBeInTheDocument();
    await expect(back.getByText("MyPreflight · Postcard 66 of 167")).toBeInTheDocument();
    const earning = canvasElement.querySelectorAll(".postcard-back__postmark textPath");
    await expect(earning[0]).toHaveTextContent("COPENHAGEN");
    await expect(earning[1]).toHaveTextContent("EKCH");

    const facts = within(canvasElement.querySelector("dl") as HTMLElement);
    await expect(facts.getByText("First landing")).toBeInTheDocument();
    await expect(facts.getByText("EKCH · SK1415")).toHaveAttribute("title", "Copenhagen Kastrup");
    await expect(facts.getByText("Landings")).toBeInTheDocument();
    await expect(facts.getByText("3")).toBeInTheDocument();
    await expect(canvasElement.querySelectorAll(".postcard-back__landing-postmark")).toHaveLength(2);
  },
};

export const OneLanding: Story = {
  args: { postcard: capeTownPostcard(true) },
  parameters: {
    docs: { description: { story: "A city landed in once carries only the postmark that earned it." } },
  },
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelectorAll("textPath")).toHaveLength(2);
    await expect(canvasElement.querySelectorAll(".postcard-back__landing-postmark")).toHaveLength(0);
  },
};

export const HomeBase: Story = {
  args: { postcard: homeBasePostcard(148) },
  parameters: {
    cardWidth: 420,
    docs: {
      description: {
        story:
          "A home base landed in 148 times carries the eight landings the API sends: the earning postmark and seven date stamps, older ones fainter under the latest. The count keeps every landing.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const facts = within(canvasElement.querySelector("dl") as HTMLElement);

    await expect(facts.getByText("148")).toBeInTheDocument();
    const stamps = canvasElement.querySelectorAll(".postcard-back__landing-postmark");
    await expect(stamps).toHaveLength(7);
    await expect(stamps[6]?.querySelectorAll("textPath")[1]).toHaveTextContent("EKCH");
  },
};

export const NoLandingOnRecord: Story = {
  args: { postcard: { ...copenhagenPostcard(true), visits: 0, firstLanding: null, landings: [] } },
  parameters: {
    docs: {
      description: {
        story:
          "With no landing in the city on record, the back keeps its message, leaves out the first landing and the count, and the postmark carries no airport.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const back = within(canvasElement);

    await expect(back.getByText("Your first visit to Copenhagen. A new city for your collection.")).toBeInTheDocument();
    await expect(back.queryByText("First landing")).toBeNull();
    await expect(canvasElement.querySelector("dl")).toBeNull();
    await expect(canvasElement.querySelectorAll("textPath")).toHaveLength(1);
  },
};

export const OnThePostcardsPage: Story = {
  parameters: {
    cardWidth: 420,
    docs: { description: { story: "At the Postcards page's larger card the type and the stamp step up." } },
  },
  play: async ({ canvasElement }) => {
    const city = within(canvasElement).getByText("Copenhagen");

    await expect(Number.parseFloat(getComputedStyle(city).fontSize)).toBe(28);
  },
};

export const LongCityName: Story = {
  args: {
    postcard: { ...capeTownPostcard(true), city: { id: "city-long", name: "Thiruvananthapuram" } },
    number: 1284,
    total: 1284,
  },
  parameters: {
    docs: {
      description: { story: "A long city name wraps inside the address and leaves the stamp its room." },
    },
  },
  play: async ({ canvasElement }) => {
    const back = within(canvasElement);
    const city = back.getAllByText("Thiruvananthapuram")[0];
    const stamp = canvasElement.querySelector(".postcard-stamp");

    await expect(back.getByText("MyPreflight · Postcard 1,284 of 1,284")).toBeInTheDocument();
    await expect(city?.getBoundingClientRect().right).toBeLessThanOrEqual(stamp?.getBoundingClientRect().left ?? 0);
  },
};
