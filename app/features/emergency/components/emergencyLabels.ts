import {
  dangerousGoodsOptions,
  emergencyCategoryOptions,
  emergencyIntentionOptions,
  emergencySquawkOptions,
  emergencyThreatLevelOptions,
  emergencyUrgencyOptions,
} from "~/features/emergency/form";
import type {
  DangerousGoodsClass,
  EmergencyCategory,
  EmergencyIntention,
  EmergencySquawk,
  EmergencyThreatLevel,
  EmergencyUrgency,
} from "~/features/emergency/model/emergency.model";
import { buildEnumLookup } from "~/shared/lib/buildEnumLookup";

export const urgencyLabel = buildEnumLookup<EmergencyUrgency>(emergencyUrgencyOptions);
export const threatLevelLabel = buildEnumLookup<EmergencyThreatLevel>(emergencyThreatLevelOptions);
export const categoryLabel = buildEnumLookup<EmergencyCategory>(emergencyCategoryOptions);
export const squawkLabel = buildEnumLookup<EmergencySquawk>(emergencySquawkOptions);
export const intentionLabel = buildEnumLookup<EmergencyIntention>(emergencyIntentionOptions);
export const dangerousGoodsLabel = buildEnumLookup<DangerousGoodsClass>(dangerousGoodsOptions);
