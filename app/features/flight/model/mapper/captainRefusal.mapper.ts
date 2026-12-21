// The API's refusals of a captain are told apart by their message, so rewording one in mypreflight/api drops the
// page to its generic message: change both sides together.
const NOT_A_PILOT = "only a pilot can be the captain";

const NOT_READY = "cannot assign a captain";

const NO_SUCH_USER = "user with given id does not exist";

const CHANGED_CONCURRENTLY = "changed by another request";

const ANOTHER_CAPTAIN = "assigned to another captain";

const NO_CAPTAIN = "have not assigned it a captain";

type FailureReason = {
  message?: unknown;
};

export function describeCaptainRefusal(reason: unknown): string | null {
  const { message } = (reason ?? {}) as FailureReason;

  if (typeof message !== "string") {
    return null;
  }

  const text = message.toLowerCase();

  if (text.includes(NOT_A_PILOT)) {
    return "Only a pilot can captain a flight. Find a cabin crew account instead.";
  }
  if (text.includes(NOT_READY)) {
    return "The pilot has already checked in, so the captain can no longer change. Reload the page.";
  }
  if (text.includes(NO_SUCH_USER)) {
    return "That pilot’s account no longer exists. Find the captain again.";
  }
  if (text.includes(CHANGED_CONCURRENTLY)) {
    return "The flight changed while you were choosing. Reload the page and try again.";
  }

  return null;
}

export function describeCheckInRefusal(reason: unknown): string | null {
  const { message } = (reason ?? {}) as FailureReason;

  if (typeof message !== "string") {
    return null;
  }

  const text = message.toLowerCase();

  if (text.includes(ANOTHER_CAPTAIN)) {
    return "Operations released this flight to another pilot, so only they can check in.";
  }
  if (text.includes(NO_CAPTAIN)) {
    return "Operations haven’t given this flight a captain yet, so nobody can check in.";
  }
  if (text.includes(CHANGED_CONCURRENTLY)) {
    return "The flight changed while you were checking in. Reload the page and try again.";
  }

  return null;
}
