import type { Meta, StoryObj } from "@storybook/react-vite";
import React from "react";
import { expect, fn, userEvent, waitFor } from "storybook/test";
import { UseAuth } from "~/app-state/useAuth";
import { WeatherSource } from "~/features/airport/model/airport.model";
import { ChangeSourcePreferenceModal } from "~/features/user/components/ChangeSourcePreferenceModal";
import type { SourcePreference } from "~/features/user/model/sourcePreferences.model";
import type { User } from "~/features/user/model/user.model";
import { pilotSession, rickDoe } from "../fixtures/pilot";
import { withApi } from "../support/api";
import { openedDialog } from "../support/modal";

type SourceArgs = {
  preference: SourcePreference;
  current: string;
  close: () => void;
  onChanged: () => void;
  refreshUser: () => Promise<void>;
};

const saved = fn(async () => ({}) as User);
const refused = fn(async (): Promise<User> => Promise.reject({ statusCode: 500, error: "Internal Server Error" }));
const unanswered = fn((): Promise<User> => new Promise<never>(() => {}));

const meta = {
  title: "Account/Change source preference",
  render: ({ refreshUser, ...args }) => (
    <UseAuth.Provider value={pilotSession(rickDoe, refreshUser)}>
      <ChangeSourcePreferenceModal {...args} />
    </UseAuth.Provider>
  ),
  decorators: [withApi({ userService: { updateOwnProfile: saved } })],
  args: {
    preference: "defaultWeatherSource",
    current: WeatherSource.AviationWeatherGov,
    close: fn(),
    onChanged: fn(),
    refreshUser: fn(async () => {}),
  },
  argTypes: {
    preference: { control: "radio", options: ["defaultWeatherSource", "defaultAtisSource"] },
    close: { control: false },
    onChanged: { control: false },
    refreshUser: { control: false },
  },
  parameters: {
    docs: {
      description: {
        component: `
Opens from Change source in either source row of the account page, for every role. One dialog serves two preferences:

- **Airport weather source.** Which provider airport weather opens on: AviationWeather, with METAR and TAF, or
  SayIntentions AI, which also publishes ATIS.
- **ATIS source.** Which ATIS each airport, and the runways it puts in use, opens on: SayIntentions AI's, or the real
  digital ATIS (the FAA's for US airports, or one requested over datalink in the last 6 hours).

It only sets where things open; the source can still be switched on any airport. Save stays off until another source
is picked, and saving re-reads the account so the row shows the new source.
`,
      },
    },
  },
} satisfies Meta<SourceArgs>;

export default meta;

type Story = StoryObj<typeof meta>;

export const ChangingTheWeatherSource: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "A pilot reading AviationWeather moves to SayIntentions AI, which publishes ATIS alongside METAR and TAF.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Change weather source");
    await expect(dialog.getByRole("radio", { name: /AviationWeather/ })).toBeChecked();
    await expect(dialog.getByRole("radio", { name: /AviationWeather/ })).toHaveAccessibleDescription(
      "Real-world observations from AviationWeather service. Publishes METAR and TAF data.",
    );
    await expect(dialog.getAllByRole("radio")).toHaveLength(2);
    await expect(dialog.getByRole("button", { name: /^Save changes/ })).toBeDisabled();

    await userEvent.click(dialog.getByRole("radio", { name: /SayIntentions AI/ }));
    await userEvent.click(dialog.getByRole("button", { name: /^Save changes/ }));

    await waitFor(() => expect(args.onChanged).toHaveBeenCalled());
    await expect(saved).toHaveBeenCalledWith({ defaultWeatherSource: WeatherSource.SayIntentions });
    await expect(args.refreshUser).toHaveBeenCalled();
    await expect(args.close).not.toHaveBeenCalled();
  },
};

export const ChangingTheAtisSource: Story = {
  args: { preference: "defaultAtisSource", current: WeatherSource.SayIntentions },
  parameters: {
    docs: {
      description: {
        story:
          "A pilot on SayIntentions AI's ATIS switches to the real digital ATIS, saved as the FAA's source, with ⌘↵.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Change ATIS source");
    await expect(dialog.getByRole("radio", { name: /SayIntentions AI/ })).toBeChecked();
    await expect(dialog.getByRole("radio", { name: /Real/ })).toHaveAccessibleDescription(
      "The newest real digital ATIS: the FAA's for US airports, or one an aircraft requested over datalink in the last 6 hours (atis.guru).",
    );
    await expect(dialog.getAllByRole("radio")).toHaveLength(2);

    await userEvent.click(dialog.getByRole("radio", { name: /Real/ }));
    await userEvent.keyboard("{Meta>}{Enter}{/Meta}");

    await waitFor(() => expect(args.onChanged).toHaveBeenCalled());
    await expect(saved).toHaveBeenCalledWith({ defaultAtisSource: WeatherSource.FaaDatis });
    await expect(args.refreshUser).toHaveBeenCalled();
  },
};

export const NothingChanged: Story = {
  parameters: {
    docs: {
      description: {
        story: "The pilot picked the source they already have, so Save stays off and ⌘↵ does nothing.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const dialog = await openedDialog(canvasElement, "Change weather source");
    await userEvent.click(dialog.getByRole("radio", { name: /SayIntentions AI/ }));
    await userEvent.click(dialog.getByRole("radio", { name: /AviationWeather/ }));
    await userEvent.keyboard("{Meta>}{Enter}{/Meta}");

    await expect(dialog.getByRole("button", { name: /^Save changes/ })).toBeDisabled();
    await expect(saved).not.toHaveBeenCalled();
  },
};

export const Saving: Story = {
  decorators: [withApi({ userService: { updateOwnProfile: unanswered } })],
  parameters: {
    docs: {
      description: {
        story:
          "The API hasn't answered yet, so the confirm reads Saving…, the sources are locked and neither button can be pressed.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Change weather source");
    await userEvent.click(dialog.getByRole("radio", { name: /SayIntentions AI/ }));
    await userEvent.click(dialog.getByRole("button", { name: /^Save changes/ }));

    await waitFor(() => expect(dialog.getByRole("button", { name: /Saving/ })).toBeDisabled());
    await expect(dialog.getByRole("button", { name: /^Cancel/ })).toBeDisabled();
    for (const radio of dialog.getAllByRole("radio")) {
      await expect(radio).toBeDisabled();
    }
    await expect(unanswered).toHaveBeenCalledWith({ defaultWeatherSource: WeatherSource.SayIntentions });
    await expect(args.onChanged).not.toHaveBeenCalled();
  },
};

export const WeatherSourceNotSaved: Story = {
  decorators: [withApi({ userService: { updateOwnProfile: refused } })],
  parameters: {
    docs: {
      description: {
        story: "The API failed to save, so the dialog stays open with the pilot's pick and says to try again.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Change weather source");
    await userEvent.click(dialog.getByRole("radio", { name: /SayIntentions AI/ }));
    await userEvent.click(dialog.getByRole("button", { name: /^Save changes/ }));

    await expect(await dialog.findByRole("alert")).toHaveTextContent(
      "Weather source could not be changed. Try again in a moment.",
    );
    await expect(dialog.getByRole("radio", { name: /SayIntentions AI/ })).toBeChecked();
    await expect(dialog.getByRole("button", { name: /^Save changes/ })).toBeEnabled();
    await expect(args.refreshUser).not.toHaveBeenCalled();
    await expect(args.onChanged).not.toHaveBeenCalled();
  },
};

export const AtisSourceNotSaved: Story = {
  args: { preference: "defaultAtisSource", current: WeatherSource.FaaDatis },
  decorators: [withApi({ userService: { updateOwnProfile: refused } })],
  parameters: {
    docs: {
      description: { story: "The same failure for the ATIS source, in its own words." },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Change ATIS source");
    await expect(dialog.getByRole("radio", { name: /Real/ })).toBeChecked();
    await userEvent.click(dialog.getByRole("radio", { name: /SayIntentions AI/ }));
    await userEvent.click(dialog.getByRole("button", { name: /^Save changes/ }));

    await expect(await dialog.findByRole("alert")).toHaveTextContent(
      "ATIS source could not be changed. Try again in a moment.",
    );
    await expect(refused).toHaveBeenCalledWith({ defaultAtisSource: WeatherSource.SayIntentions });
    await expect(args.onChanged).not.toHaveBeenCalled();
  },
};

export const KeepingTheSource: Story = {
  parameters: {
    docs: {
      description: { story: "Cancel and Escape both close it and the source stays as it was." },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Change weather source");
    await userEvent.click(dialog.getByRole("radio", { name: /SayIntentions AI/ }));
    await userEvent.click(dialog.getByRole("button", { name: /^Cancel/ }));
    await userEvent.keyboard("{Escape}");

    await expect(args.close).toHaveBeenCalledTimes(2);
    await expect(saved).not.toHaveBeenCalled();
  },
};
