import type { Gate } from "~/features/gate/model/gate.model";
import type { Terminal } from "~/features/terminal";

export type TerminalGateGroup = {
  terminal: Terminal | null;
  gates: Gate[];
};
