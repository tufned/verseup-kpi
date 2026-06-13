import { m } from "~/paraglide/messages";

export const getHowItWorksHeadline = () => m.how_headline();

export const getHowItWorksEyebrow = () => m.how_eyebrow();

export const getHowItWorksSteps = () => [
  {
    number: "1",
    title: m.how_step_1_title(),
    description: m.how_step_1_description(),
    illustration: "/images/how-it-works/step-1.webp"
  },
  {
    number: "2",
    title: m.how_step_2_title(),
    description: m.how_step_2_description(),
    illustration: "/images/how-it-works/step-2.webp"
  },
  {
    number: "3",
    title: m.how_step_3_title(),
    description: m.how_step_3_description(),
    illustration: "/images/how-it-works/step-3.webp"
  }
];
