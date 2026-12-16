import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";
import { EnvelopeCeremony } from "~/features/postcard/components/Ceremony/EnvelopeCeremony";
import { capeTownPostcard, copenhagenPostcard } from "../../fixtures/postcards";

const meta = {
  title: "Home/Postcards/Envelope ceremony",
  component: EnvelopeCeremony,
  args: {
    postcards: [capeTownPostcard(false)],
    collection: [capeTownPostcard(false), copenhagenPostcard(true)],
    total: 1284,
    close: fn(),
    onPresented: fn(),
  },
  argTypes: {
    postcards: {
      control: false,
      description: "The postcards to open, oldest first; each opens from its own envelope.",
    },
    collection: { control: false, description: "The pilot's whole collection, newest first, which numbers each card." },
    total: { description: "How many cities have a postcard." },
    origin: { control: false, description: "The envelope on the card, which the stage grows from." },
    landing: { control: false, description: "The front of the stack, which the last card flies into." },
    close: { description: "Called once the last card is in, or when the pilot closes the ceremony." },
    onPresented: { description: "Called with each postcard as it is shown, which marks it seen." },
  },
  parameters: {
    layout: "fullscreen",
    docs: {
      story: { inline: false, height: "720px" },
      description: {
        component: `
Opens a new postcard. The envelope grows out of the dashboard card, the seal pops and the flap folds back,
the card slides out and settles, the postmark strikes with the city and the date, then the card turns over to its art
with a burst of confetti behind it. **Add to collection** flies the card into the front of the stack.
Several waiting postcards open one after another. With reduced motion every step is a short fade.
Escape or the close button ends it at once; focus stays inside until then and returns to the envelope afterwards.
`,
      },
    },
  },
} satisfies Meta<typeof EnvelopeCeremony>;

export default meta;

type Story = StoryObj<typeof meta>;

export const OnePostcard: Story = {
  parameters: { docs: { description: { story: "One postcard waits. Add to collection ends the ceremony." } } },
};

export const SeveralPostcards: Story = {
  parameters: {
    docs: {
      description: {
        story: "Two postcards wait. The first offers Add and open the next, and the second opens from a new envelope.",
      },
    },
  },
  args: {
    postcards: [copenhagenPostcard(false), capeTownPostcard(false)],
    collection: [capeTownPostcard(false), copenhagenPostcard(false)],
  },
};
