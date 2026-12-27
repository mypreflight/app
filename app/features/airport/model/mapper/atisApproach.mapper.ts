const APPROACH_NAMES: Record<string, string> = {
  ILS: "ILS",
  GLS: "GLS",
  LOC: "LOC",
  LOCALIZER: "LOC",
  RNAV: "RNAV",
  RNP: "RNP",
  VOR: "VOR",
  VISUAL: "Visual",
};

/** After these a runway is no longer the one the approach before it leads to. */
const OTHER_MATTERS = new Set(["DEP", "DEPS", "DEPG", "DEPARTING", "DEPARTURE", "DEPARTURES", "WIND", "TRL", "QNH"]);

const OUT_OF_USE = /\b(OTS|U\/S|OUT OF SERVICE|CLSD|CLOSED|UNAVAILABLE|UNMONITORED|UNUSABLE|NOT)\b/;
const NOTICES = /\b(NOTAMS?|NOTICES?)\b/;
const DESIGNATOR = /^\d{1,2}[LCR]?$/;

/** "RWY33L" and "runway 4 right" become words of their own: "RWY 33L", "runway 4R". */
function withRunwaysApart(text: string): string {
  return text
    .replace(/\b(RUNWAYS?|RWYS?|RYS?)(\d)/g, "$1 $2")
    .replace(/\b(\d{1,2})\s+(LEFT|RIGHT|CENTER|CENTRE)\b/g, (_, number: string, side: string) => number + side[0]);
}

function approachIn(phrase: string, designator: string): string | null {
  const words = phrase.split(/[^A-Z0-9]+/).filter((word) => word !== "");
  let approach: string | null = null;
  let hasRunway = false;

  for (const [index, word] of words.entries()) {
    const isVisual = word === "VIS" && DESIGNATOR.test(words[index + 1] ?? "");
    const named = isVisual ? "Visual" : (APPROACH_NAMES[word] ?? null);

    if (named !== null) {
      // "RNP or VOR approach to runway 07" offers both, and the first is the one to expect.
      approach = approach === null || hasRunway ? named : approach;
      hasRunway = false;
    } else if (OTHER_MATTERS.has(word)) {
      approach = null;
    } else if (DESIGNATOR.test(word)) {
      hasRunway = true;
      if (approach !== null && word.padStart(designator.length, "0") === designator) {
        return approach;
      }
    }
  }

  return null;
}

/** The approach an ATIS gives for a runway, such as "ILS"; null when it names none. */
export function atisApproach(content: string, designator: string): string | null {
  const [announced] = withRunwaysApart(content.toUpperCase()).split(NOTICES);

  for (const phrase of announced.split(/[.\n]/)) {
    const approach = OUT_OF_USE.test(phrase) ? null : approachIn(phrase, designator);
    if (approach !== null) {
      return approach;
    }
  }

  return null;
}
