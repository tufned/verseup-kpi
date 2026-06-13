import { m } from "~/paraglide/messages";

export const getFinalCta = () => ({
  headline: m.final_cta_headline(),
  trustLine: m.final_cta_trust_line(),
  cta: m.final_cta_cta(),
  bookDemoCta: m.final_cta_book_demo(),
  socialProof: m.final_cta_social_proof()
});
