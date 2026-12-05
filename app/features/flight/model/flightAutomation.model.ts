export type AutomationCondition = {
  ok: boolean;
  text: string;
};

export type AutomationState = {
  isAutomatic: boolean;
  subject: string;
  title: string;
  description: string;
  conditions: AutomationCondition[];
};
