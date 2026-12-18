import type { Decorator, Meta, StoryObj } from "@storybook/react-vite";
import React from "react";
import { expect, within } from "storybook/test";
import { PostcardBack } from "~/features/postcard/components/PostcardBack";
import { capeTownPostcard, copenhagenPostcard } from "../../fixtures/postcards";

function onCard(width: number): Decorator {
  return (Story) => (
    <div className="relative" style={{ width, aspectRatio: "3 / 4" }}>
      <div className="postcard-face">
        <Story />
      </div>
    </div>
  );
}

const meta = {
  title: "Home/Postcards/Postcard back",
  component: PostcardBack,
  decorators: [onCard(300)],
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
its arc and the day it arrived, the message on the left of the divider with the first landing in the city (airport and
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
    docs: { description: { story: "At the ceremony's 300px card." } },
  },
  play: async ({ canvasElement }) => {
    const back = within(canvasElement);

    await expect(back.getByText("Greetings from")).toBeInTheDocument();
    await expect(back.getByText("Your first visit to Copenhagen. A new city for your collection.")).toBeInTheDocument();
    await expect(back.getByText("MyPreflight · Postcard 66 of 167")).toBeInTheDocument();
    await expect(canvasElement.querySelector("textPath")).toHaveTextContent("COPENHAGEN");

    const facts = within(canvasElement.querySelector("dl") as HTMLElement);
    await expect(facts.getByText("First landing")).toBeInTheDocument();
    await expect(facts.getByText("EKCH · SK1415")).toHaveAttribute("title", "Copenhagen Kastrup");
    await expect(facts.getByText("Landings")).toBeInTheDocument();
    await expect(facts.getByText("3")).toBeInTheDocument();
  },
};

export const NoLandingOnRecord: Story = {
  args: { postcard: { ...copenhagenPostcard(true), visits: 0, firstLanding: null } },
  parameters: {
    docs: {
      description: {
        story:
          "With no landing in the city on record, the back keeps its message and leaves out the first landing and the count.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const back = within(canvasElement);

    await expect(back.getByText("Your first visit to Copenhagen. A new city for your collection.")).toBeInTheDocument();
    await expect(back.queryByText("First landing")).toBeNull();
    await expect(canvasElement.querySelector("dl")).toBeNull();
  },
};

export const OnThePostcardsPage: Story = {
  decorators: [onCard(420)],
  parameters: {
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
