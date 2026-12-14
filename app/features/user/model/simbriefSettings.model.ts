export const simbriefSeatsSectionId = "simbrief-seats";

export const simbriefSeatsSettingsPath = `/me/account#${simbriefSeatsSectionId}`;

export const simbriefSeatsSetting = {
  label: "SimBrief pax validation",
  noteWhenOff:
    "Checks that your SimBrief plan carries no more passengers than your aircraft seats. While it’s off, you can still accept such a plan: the passenger list stops at the seats, and the weights stay as planned.",
  noteWhenOn:
    "Checks that your SimBrief plan carries no more passengers than your aircraft seats. A plan with more is refused at import until you edit it in SimBrief.",
} as const;

export const simbriefSettingsLoadFailureMessage =
  "SimBrief settings could not be loaded. Reload the page to try again.";
