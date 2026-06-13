import { SUPPORT_EMAIL } from "@verseup/core";
import { m } from "~/paraglide/messages";

export const getFooter = () => ({
  copyright: m.footer_copyright({ year: new Date().getFullYear() }),
  contactEmail: SUPPORT_EMAIL
});

export const getTeam = () => [
  {
    name: "Pavlo Parafilo",
    role: "COO",
    bio: m.team_pavlo_bio(),
    linkedin: "https://www.linkedin.com/in/pavlo-parafilo-4a7441258/",
    avatar: "/images/IMAGE-Pavlo.jpg"
  },
  {
    name: "Denys Funderat",
    role: "CEO & CTO",
    bio: m.team_denys_bio(),
    linkedin: "https://www.linkedin.com/in/defunderat",
    avatar: "/images/DSC06719_compressed_square.jpg"
  }
];

export type TeamMember = ReturnType<typeof getTeam>[number];
