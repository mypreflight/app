import type { Runway } from "~/features/runway";
import { computeRunwayRibbons } from "~/features/runway/model/calculation/runwayPairs.calculation";

const RUNWAY_WORDS = new Set(["RWY", "RWYS", "RUNWAY", "RUNWAYS"]);
const SIDE_WORDS = new Map([
  ["L", "L"],
  ["LEFT", "L"],
  ["C", "C"],
  ["CENTER", "C"],
  ["CENTRE", "C"],
  ["R", "R"],
  ["RIGHT", "R"],
]);
const JOINER_WORDS = new Set(["AND", "/"]);
const LINK_WORDS = new Set(["IS", "ARE", "NOW", "TEMPORARILY"]);
const CLOSED_WORDS = new Set(["CLSD", "CLOSED", "OTS", "UNSERVICEABLE", "UNAVAILABLE", "UNAVBL"]);
const DESIGNATOR = /^(\d{1,2})([LCR])?$/;
const NUMBER = /^\d{1,2}$/;

type Designators = {
  designators: string[];
  next: number;
};

type Designator = {
  designator: string;
  next: number;
};

function tokensOf(text: string): string[] {
  return (
    text
      .toUpperCase()
      .replace(/\bU\/S\b/g, " UNSERVICEABLE ")
      .replace(/\bOUT OF SERVICE\b/g, " UNSERVICEABLE ")
      .match(/[A-Z0-9]+|[./]/g) ?? []
  );
}

function normalised(designator: string): string {
  const match = DESIGNATOR.exec(designator.toUpperCase());

  return match === null ? designator.toUpperCase() : `${match[1].padStart(2, "0")}${match[2] ?? ""}`;
}

function designatorAt(tokens: string[], at: number): Designator | null {
  const token = tokens[at];

  if (token === undefined) {
    return null;
  }

  if (NUMBER.test(token)) {
    const side = SIDE_WORDS.get(tokens[at + 1] ?? "");

    return side === undefined
      ? { designator: normalised(token), next: at + 1 }
      : { designator: normalised(`${token}${side}`), next: at + 2 };
  }

  return DESIGNATOR.test(token) ? { designator: normalised(token), next: at + 1 } : null;
}

function designatorsAt(tokens: string[], at: number): Designators {
  const designators: string[] = [];
  let next = at;

  while (true) {
    const found = designatorAt(tokens, next);

    if (found === null) {
      return { designators, next };
    }

    designators.push(found.designator);
    next = found.next;

    if (!JOINER_WORDS.has(tokens[next] ?? "")) {
      return { designators, next };
    }

    next += 1;
  }
}

function closedDesignators(text: string): string[] {
  const tokens = tokensOf(text);

  return tokens.flatMap((token, at) => {
    if (!RUNWAY_WORDS.has(token)) {
      return [];
    }

    const { designators, next } = designatorsAt(tokens, at + 1);
    let after = next;

    while (LINK_WORDS.has(tokens[after] ?? "")) {
      after += 1;
    }

    return CLOSED_WORDS.has(tokens[after] ?? "") ? designators : [];
  });
}

export function closedRunwayIds(texts: string[], runways: Runway[]): string[] {
  const closed = new Set(texts.flatMap(closedDesignators));

  return computeRunwayRibbons(runways)
    .filter(({ ends }) => ends.some((end) => closed.has(normalised(end.designator))))
    .flatMap(({ ends }) => ends.map(({ id }) => id));
}
