/* eslint-disable quotes */
import { LANGUAGE, OfferingBillingMode } from "@verseup/core";
import type {
  PaymentReminderEmailGroup,
  PaymentReminderEmailItem
} from "../../../payment-reminder/payment-reminder.utils";
import {
  escapeHtml,
  renderEmailButton,
  renderReminderLayout,
  resolveReminderLanguage,
  type ReminderEmailContent
} from "./shared";

const COPY = {
  [LANGUAGE.UK]: {
    subject: (tutorName: string) => `Час поповнити баланс у ${tutorName}`,
    preview: (tutorName: string) => `Нагадування про поповнення балансу за заняття з ${tutorName}.`,
    title: "Час поповнити баланс",
    emoji: "💳",
    greeting: (clientName: string) => `Привіт, ${clientName}!`,
    intro: (tutorName: string) =>
      `Це автоматичне нагадування від VerseUp: за заняття з ${tutorName} баланс потребує поповнення. Деталі — нижче.`,
    balanceLabel: "Залишок",
    payButton: "Сплатити",
    footer: "Лист надіслано автоматично за допомогою VerseUp. Відповідати на нього не потрібно.",
    textIntro: (tutorName: string) =>
      `Це автоматичне нагадування від VerseUp: за заняття з ${tutorName} баланс потребує поповнення.`
  },
  [LANGUAGE.EN]: {
    subject: (tutorName: string) => `Time to top up your balance with ${tutorName}`,
    preview: (tutorName: string) => `A reminder to top up your lesson balance with ${tutorName}.`,
    title: "Time to top up",
    emoji: "💳",
    greeting: (clientName: string) => `Hi, ${clientName}!`,
    intro: (tutorName: string) =>
      `This is an automated reminder from VerseUp: your lesson balance with ${tutorName} needs a top-up. Details are below.`,
    balanceLabel: "Balance",
    payButton: "Pay now",
    footer: "This is an automated message from VerseUp. No need to reply.",
    textIntro: (tutorName: string) =>
      `This is an automated reminder from VerseUp: your lesson balance with ${tutorName} needs a top-up.`
  }
} as const;

export function buildPaymentReminderEmail(group: PaymentReminderEmailGroup): ReminderEmailContent {
  const language = resolveReminderLanguage(group.language);
  const copy = COPY[language];
  const itemText = group.items
    .map(
      (item) =>
        `- ${item.offeringTitle}: ${copy.balanceLabel.toLowerCase()} ${formatBalance(
          item.balance,
          item.billingMode,
          language
        )}. ${copy.payButton}: ${item.checkoutUrl}`
    )
    .join("\n");

  return {
    subject: copy.subject(group.tutorName),
    text: [
      copy.greeting(group.clientName),
      "",
      copy.textIntro(group.tutorName),
      "",
      itemText,
      "",
      copy.footer
    ].join("\n"),
    html: renderReminderLayout({
      language,
      previewText: copy.preview(group.tutorName),
      title: copy.title,
      emoji: copy.emoji,
      children: [
        `<p style="margin:0 0 8px;font-size:17px;line-height:24px;font-weight:600;color:#141414;">${escapeHtml(copy.greeting(group.clientName))}</p>`,
        `<p style="margin:0 0 26px;font-size:15px;line-height:24px;color:#3f3f3f;">${escapeHtml(copy.intro(group.tutorName))}</p>`,
        group.items.map((item) => renderPaymentItem(item, language)).join("")
      ].join(""),
      footer: copy.footer
    })
  };
}

function renderPaymentItem(item: PaymentReminderEmailItem, language: LANGUAGE): string {
  const copy = COPY[language];
  const balanceText = formatBalance(item.balance, item.billingMode, language);

  return [
    '<table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="background:#f6f6f6;border-radius:18px;margin:0 0 14px;">',
    '<tr><td style="padding:22px;">',
    `<p style="margin:0 0 4px;font-size:16px;font-weight:700;color:#141414;line-height:22px;">${escapeHtml(item.offeringTitle)}</p>`,
    `<p style="margin:0;font-size:14px;color:#737373;"><span style="font-weight:600;color:#525252;">${escapeHtml(copy.balanceLabel)}:</span> ${escapeHtml(balanceText)}</p>`,
    renderEmailButton(copy.payButton, item.checkoutUrl),
    "</td></tr>",
    "</table>"
  ].join("");
}

function formatBalance(
  balance: number,
  billingMode: OfferingBillingMode,
  language: LANGUAGE
): string {
  if (language === LANGUAGE.EN) {
    return billingMode === OfferingBillingMode.Subscription
      ? `${balance} ${Math.abs(balance) === 1 ? "day" : "days"}`
      : `${balance} ${Math.abs(balance) === 1 ? "appointment" : "appointments"}`;
  }

  return billingMode === OfferingBillingMode.Subscription
    ? `${balance} ${getDaysWord(balance)}`
    : `${balance} ${getLessonsWord(balance)}`;
}

function getLessonsWord(value: number): string {
  const absoluteValue = Math.abs(value);
  const lastDigit = absoluteValue % 10;
  const lastTwoDigits = absoluteValue % 100;

  if (lastDigit === 1 && lastTwoDigits !== 11) {
    return "заняття";
  }

  if (lastDigit >= 2 && lastDigit <= 4 && (lastTwoDigits < 12 || lastTwoDigits > 14)) {
    return "заняття";
  }

  return "занять";
}

function getDaysWord(value: number): string {
  const absoluteValue = Math.abs(value);
  const lastDigit = absoluteValue % 10;
  const lastTwoDigits = absoluteValue % 100;

  if (lastDigit === 1 && lastTwoDigits !== 11) {
    return "день";
  }

  if (lastDigit >= 2 && lastDigit <= 4 && (lastTwoDigits < 12 || lastTwoDigits > 14)) {
    return "дні";
  }

  return "днів";
}
