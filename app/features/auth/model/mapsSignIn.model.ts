/** What MyPreflight Maps sends along, to know its own sign-in when the browser comes back. */
export type MapsSignInRequest = {
  state: string;
  codeChallenge: string;
};

export type MapsSignInState =
  | { status: "continuing" }
  | { status: "incomplete" }
  | { status: "failed"; message: string };
