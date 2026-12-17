import type { Decorator, Meta, StoryObj } from "@storybook/react-vite";
import React from "react";
import { PostcardsBox } from "~/features/postcard/components/Dashboard/PostcardsBox";
import { PostcardsProvider } from "~/features/postcard/hooks/usePostcards";
import type { MyPostcardCollection } from "~/features/postcard/model/postcard.model";
import { UserRole } from "~/features/user/model/user.model";
import { capeTownPostcard, copenhagenPostcard, postcardCollection } from "../../fixtures/postcards";
import { withApi } from "../../support/api";
import { signedInAs } from "../../support/auth";
import { atWidth, CARD_WIDTHS } from "../../support/frames";

const withPostcards: Decorator = (Story) => (
  <PostcardsProvider>
    <Story />
  </PostcardsProvider>
);

function serving(collection: MyPostcardCollection | null): Decorator[] {
  return [
    withPostcards,
    withApi({
      myPostcardService: {
        fetchMine: () => (collection === null ? Promise.reject(new Error("offline")) : Promise.resolve(collection)),
        markSeen: () => Promise.resolve(),
      },
    }),
  ];
}

const meta = {
  title: "Home/Postcards/Card",
  component: PostcardsBox,
  decorators: [signedInAs(UserRole.CabinCrew), atWidth(CARD_WIDTHS.laptop)],
  parameters: {
    docs: {
      description: {
        component: `
The pilot's postcards on the dashboard. The latest art from the collection sits in a stack, newest in front,
with a blank card behind; a postcard the pilot has not opened yet waits sealed in an envelope on top of it.
Opening the envelope, or the Open button beside it, plays the envelope ceremony and flies each card into the stack.
Once nothing waits, the side reads the most recent city and how many cities are left. The footer opens the collection.
`,
      },
    },
  },
} satisfies Meta<typeof PostcardsBox>;

export default meta;

type Story = StoryObj<typeof meta>;

export const NewPostcardAwaits: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "The pilot reached a new city since they last looked. Its postcard waits sealed in the envelope on top of the stack.",
      },
    },
  },
  decorators: serving(postcardCollection([capeTownPostcard(false), copenhagenPostcard(true)])),
};

export const Collected: Story = {
  parameters: {
    docs: {
      description: {
        story: "Every postcard has been opened. The newest art stands in front, with the most recent city beside it.",
      },
    },
  },
  decorators: serving(postcardCollection([capeTownPostcard(true), copenhagenPostcard(true)])),
};

export const FirstPostcardAwaits: Story = {
  parameters: {
    docs: { description: { story: "The pilot's first postcard: nothing is in the stack yet, only the envelope." } },
  },
  decorators: serving(postcardCollection([copenhagenPostcard(false)])),
};

export const NoPostcardsYet: Story = {
  parameters: { docs: { description: { story: "The pilot has not visited a city with a postcard yet." } } },
  decorators: serving(postcardCollection([])),
};

export const LoadFailed: Story = {
  parameters: { docs: { description: { story: "The collection could not be loaded." } } },
  decorators: serving(null),
};
