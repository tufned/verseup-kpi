import { SUPPORT_EMAIL } from "@verseup/core";
import { m } from "~/paraglide/messages";

export const getFaq = () => ({
  headline: m.faq_headline(),
  contactCard: {
    title: m.faq_contact_title(),
    cta: m.faq_contact_cta(),
    href: "mailto:" + SUPPORT_EMAIL
  },
  items: [
    {
      question: m.faq_item_1_question(),
      answer: m.faq_item_1_answer()
    },
    {
      question: m.faq_item_2_question(),
      answer: m.faq_item_2_answer()
    },
    {
      question: m.faq_item_3_question(),
      answer: m.faq_item_3_answer()
    },
    {
      question: m.faq_item_4_question(),
      answer: m.faq_item_4_answer()
    },
    {
      question: m.faq_item_5_question(),
      answer: m.faq_item_5_answer()
    },
    {
      question: m.faq_item_6_question(),
      answer: m.faq_item_6_answer()
    },
    {
      question: m.faq_item_7_question(),
      answer: m.faq_item_7_answer()
    }
  ]
});
