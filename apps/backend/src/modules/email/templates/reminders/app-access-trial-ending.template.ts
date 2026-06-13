import { LANGUAGE } from "@verseup/core";
import {
  escapeHtml,
  renderEmailButton,
  renderReminderLayout,
  resolveReminderLanguage,
  type ReminderEmailContent
} from "./shared";

const COPY = {
  [LANGUAGE.UK]: {
    subject: "Ваш пробний доступ до VerseUp завершується",
    preview: "Пробний доступ завершується менш ніж за 24 години.",
    title: "Пробний доступ завершується",
    emoji: "⏰",
    greeting: (displayName: string) => `Привіт, ${displayName}!`,
    intro:
      "Ваш пробний доступ до VerseUp завершується менш ніж за 24 години. Щоб продовжити роботу без перерви, оберіть зручний план.",
    plan: (renewalPrice: string) => `Плани VerseUp починаються від ${renewalPrice}.`,
    button: "Обрати план",
    footer: (supportEmail: string) =>
      `Потрібна допомога? Напишіть нам на ${supportEmail} — ми відповімо.`
  },
  [LANGUAGE.EN]: {
    subject: "Your VerseUp trial is ending soon",
    preview: "Your trial ends in less than 24 hours.",
    title: "Your trial ends soon",
    emoji: "⏰",
    greeting: (displayName: string) => `Hi ${displayName},`,
    intro:
      "Your VerseUp trial ends in less than 24 hours. Choose a plan to keep your workflow uninterrupted.",
    plan: (renewalPrice: string) => `Plans start at ${renewalPrice}.`,
    button: "Choose a plan",
    footer: (supportEmail: string) => `Need help? Write to ${supportEmail} — we'll get back to you.`
  }
} as const;

export function buildAppAccessTrialEndingReminderEmail(params: {
  displayName: string;
  upgradeUrl: string;
  renewalPrice: string;
  supportEmail: string;
  language?: LANGUAGE;
}): ReminderEmailContent {
  const language = resolveReminderLanguage(params.language);
  const copy = COPY[language];

  return {
    subject: copy.subject,
    text: [
      copy.greeting(params.displayName),
      "",
      copy.intro,
      copy.plan(params.renewalPrice),
      "",
      `${copy.button}: ${params.upgradeUrl}`,
      "",
      copy.footer(params.supportEmail)
    ].join("\n"),
    html: renderReminderLayout({
      language,
      previewText: copy.preview,
      title: copy.title,
      emoji: copy.emoji,
      children: [
        `<p style="margin:0 0 8px;font-size:17px;line-height:24px;font-weight:600;color:#141414;">${escapeHtml(copy.greeting(params.displayName))}</p>`,
        `<p style="margin:0 0 12px;font-size:15px;line-height:24px;color:#3f3f3f;">${escapeHtml(copy.intro)}</p>`,
        `<p style="margin:0;font-size:15px;line-height:24px;color:#3f3f3f;">${escapeHtml(copy.plan(params.renewalPrice))}</p>`,
        renderEmailButton(copy.button, params.upgradeUrl)
      ].join(""),
      footer: copy.footer(params.supportEmail)
    })
  };
}
