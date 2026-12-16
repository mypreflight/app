import type { StorybookConfig } from "@storybook/react-vite";
import type { PluginOption } from "vite";

const APP_ONLY_PLUGINS = ["react-router", "prerender", "vite-plugin-pwa"];

function flatten(plugins: PluginOption[]): PluginOption[] {
  return plugins.flatMap((plugin) => (Array.isArray(plugin) ? flatten(plugin) : [plugin]));
}

function isAppOnly(plugin: PluginOption): boolean {
  return (
    typeof plugin === "object" &&
    plugin !== null &&
    "name" in plugin &&
    APP_ONLY_PLUGINS.some((prefix) => plugin.name.startsWith(prefix))
  );
}

const config: StorybookConfig = {
  stories: ["../stories/**/*.mdx", "../stories/**/*.stories.tsx"],
  addons: ["@storybook/addon-docs", "@storybook/addon-vitest"],
  framework: "@storybook/react-vite",
  core: { disableTelemetry: true },
  storySorts: [
    {
      method: "alphabetical",
      order: [
        "Introduction",
        "Home",
        [
          "Current location",
          ["Hero"],
          "Current flight",
          ["Card", "Route gauge", "Map", "Loading skeleton"],
          "Postcards",
          ["Card", "Envelope ceremony"],
          "Recent flights",
          "Next scheduled flight",
          ["Card", "Import from SimBrief", "Import progress"],
          "Your activity",
        ],
        "Current flight",
        [
          "Top bar",
          "Tracking",
          [
            "Flight phase card",
            "Lifecycle track",
            "Next step panel",
            "Final loadsheet review",
            "Fix info card",
            "Vertical profile",
          ],
          "Briefing",
          [
            "Flight briefing",
            "Phase tabs",
            "Phase state badge",
            "Phase header",
            "Document buttons",
            "Phase pages",
            "Columns",
            "Preflight",
            [
              "Airport card",
              "Stand drawing",
              "Runway drawing",
              "Runway picker",
              "Passengers summary card",
              "Crew card",
              "Ground handling card",
              "Fuel card",
              "Fuel reports",
            ],
            "En route",
            ["Fix fuel reports card", "Oceanic crossing", "ETOPS"],
            "Arrival",
          ],
          "Records",
          ["Flight records", "Records strip", "Document link"],
          "Documents",
          [
            "Document panel",
            "Briefing document",
            "Nav log",
            ["Route end", "Fixes"],
            "NOTOC",
            ["Sections", "Entries", "Changes"],
            "Passenger information list",
            "Cargo",
            ["Load checks", "Cold chain reasons"],
            "Timesheet",
            ["Timesheets", "Report predicted times"],
            "Activity log",
          ],
        ],
        "History",
        ["Flight history", ["List", "Top bar", "Flight view", "Vertical profile", "Route chart"]],
        "Account",
        ["Signed-in devices", "SimBrief pax validation", "GSX settings"],
        "Change requests",
        ["Queue row", "Headline"],
        "Sign-in",
        "App shell",
        ["Shell bars", "Top bar", "Account menu", "Theme mode switch", "Sidebar status", "Bottom bar", "Update notice"],
        "Shared",
        ["Modal", "Quantity"],
      ],
    },
  ],
  viteFinal: (viteConfig) => ({
    ...viteConfig,
    plugins: flatten(viteConfig.plugins ?? []).filter((plugin) => !isAppOnly(plugin)),
  }),
};

export default config;
