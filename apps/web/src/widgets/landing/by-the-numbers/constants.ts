import { m } from "~/paraglide/messages";

export const getByTheNumbersEyebrow = () => m.by_numbers_eyebrow();
export const getByTheNumbersHeadline = () => m.by_numbers_headline();

export const getByTheNumbersStats = () => [
  {
    value: m.by_numbers_stat_1_value(),
    label: m.by_numbers_stat_1_label(),
    description: m.by_numbers_stat_1_description(),
    emoji: "🗂️"
  },
  {
    value: m.by_numbers_stat_2_value(),
    label: m.by_numbers_stat_2_label(),
    description: m.by_numbers_stat_2_description(),
    emoji: "🔔"
  },
  {
    value: m.by_numbers_stat_3_value(),
    label: m.by_numbers_stat_3_label(),
    description: m.by_numbers_stat_3_description(),
    emoji: "🎯"
  },
  {
    value: m.by_numbers_stat_4_value(),
    label: m.by_numbers_stat_4_label(),
    description: m.by_numbers_stat_4_description(),
    emoji: "💸"
  }
];
