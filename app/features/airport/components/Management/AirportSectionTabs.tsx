import React from "react";
import {
  type AirportSection,
  type AirportSectionKey,
  airportSections,
  sectionPath,
} from "~/features/airport/components/Management/airportSections";
import { TabLinkNav } from "~/shared/ui/Tabs/TabLinkNav";

type Props = {
  basePath: string;
  airportId: string;
  activeSection: AirportSection;
  counts?: Partial<Record<AirportSectionKey, number>>;
  sections?: AirportSection[];
  label?: string;
  isCompact?: boolean;
};

export function AirportSectionTabs({
  basePath,
  airportId,
  activeSection,
  counts,
  sections = airportSections,
  label = "Airport infrastructure",
  isCompact = false,
}: Props) {
  const items = sections.map((section) => ({
    key: section.key,
    title: section.title,
    to: sectionPath(basePath, airportId, section),
    count: counts?.[section.key],
  }));

  return <TabLinkNav label={label} items={items} activeKey={activeSection.key} isCompact={isCompact} />;
}
