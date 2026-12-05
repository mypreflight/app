import type { SourceOption, SourcePreferenceCopy } from "~/features/user/model/sourcePreferences.model";

export function sourceOption(copy: SourcePreferenceCopy, value: string): SourceOption {
  return copy.options.find((option) => option.value === value) ?? copy.options[0];
}
