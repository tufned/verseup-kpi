import { Calendar02Icon, Link04Icon, Tag01Icon } from "@hugeicons/core-free-icons";
import { m } from "~/paraglide/messages";

export const PUBLIC_PROFILE_EXAMPLE_URL = "https://verseup.co/me/example";
export const PUBLIC_PROFILE_EXAMPLE_LABEL = "verseup.co/me/example";

export const getPublicProfile = () => ({
  title: m.public_profile_title(),
  description: m.public_profile_description()
});

export const getPageIncludes = () => [
  {
    icon: Link04Icon,
    title: m.public_profile_point_1_title(),
    description: m.public_profile_point_1_description()
  },
  {
    icon: Tag01Icon,
    title: m.public_profile_point_2_title(),
    description: m.public_profile_point_2_description()
  },
  {
    icon: Calendar02Icon,
    title: m.public_profile_point_3_title(),
    description: m.public_profile_point_3_description()
  }
];
