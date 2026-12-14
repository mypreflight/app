export const simbriefSeatsSectionId = "simbrief-seats";

export const simbriefSeatsSettingsPath = `/me/account#${simbriefSeatsSectionId}`;

export const simbriefSeatsSetting = {
  label: "Refuse plans with more passengers than seats",
  noteWhenOff:
    "SimBrief plans against a generic cabin, so a plan can carry more passengers than your aircraft seats. When one does, the import asks whether to take it anyway: the passenger list stops at the seats, and the weights stay as planned.",
  noteWhenOn:
    "SimBrief plans against a generic cabin, so a plan can carry more passengers than your aircraft seats. Such a plan is refused at import, and you plan it again in SimBrief.",
} as const;

export const simbriefSettingsLoadFailureMessage =
  "SimBrief settings could not be loaded. Reload the page to try again.";
