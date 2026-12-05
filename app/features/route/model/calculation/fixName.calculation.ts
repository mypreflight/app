const PSEUDO_FIX_IDENT = /^(TOC|TOD|ETP\d*)$/;

const EQUAL_TIME_POINT_IDENT = /^ETP\d*$/;

const TOP_OF_CLIMB_OR_DESCENT_IDENT = /^(TOC|TOD)$/;

export function isPseudoFix(ident: string): boolean {
  return PSEUDO_FIX_IDENT.test(ident);
}

export function isEqualTimePoint(ident: string): boolean {
  return EQUAL_TIME_POINT_IDENT.test(ident);
}

export function isTopOfClimbOrDescent(ident: string): boolean {
  return TOP_OF_CLIMB_OR_DESCENT_IDENT.test(ident);
}
