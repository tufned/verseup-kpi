/* eslint-disable quotes */
import { LANGUAGE, OfferingBillingMode } from "@verseup/core";
import {
  escapeHtml,
  renderEmailButton,
  renderReminderLayout,
  resolveReminderLanguage,
  type ReminderEmailContent
} from "../reminders/shared";

const COPY = {
  [LANGUAGE.UK]: {
    subject: (clientName: string) => `${clientName} надіслав підтвердження оплати`,
    preview: (clientName: string) => `${clientName} позначив оплату — потрібне ваше підтвердження.`,
    title: "Нова заявка на оплату",
    emoji: "💰",
    greeting: (tutorName: string) => `Привіт, ${tutorName}!`,
    intro: (clientName: string) =>
      `${clientName} позначив оплату зі своєї клієнтської сторінки. Перевірте деталі й підтвердьте отримання у VerseUp — баланс студента оновиться автоматично.`,
    service: "Послуга",
    amount: "Сума",
    quantity: "Кількість",
    openInbox: "Відкрити у VerseUp",
    footer: "Лист надіслано автоматично за допомогою VerseUp. Усі дії виконуйте у застосунку."
  },
  [LANGUAGE.EN]: {
    subject: (clientName: string) => `${clientName} submitted a payment confirmation`,
    preview: (clientName: string) =>
      `${clientName} submitted a payment — your confirmation is needed.`,
    title: "New payment confirmation",
    emoji: "💰",
    greeting: (tutorName: string) => `Hi, ${tutorName}!`,
    intro: (clientName: string) =>
      `${clientName} submitted a payment from their client page. Review the details and confirm in VerseUp — the client's balance will update automatically.`,
    service: "Service",
    amount: "Amount",
    quantity: "Quantity",
    openInbox: "Open in VerseUp",
    footer: "This is an automated message from VerseUp. Manage everything inside the app."
  }
} as const;

export function buildTutorPaymentConfirmationRequestedEmail(params: {
  tutorName: string;
  clientName: string;
  offeringTitle: string;
  billingMode: OfferingBillingMode;
  unitsCount: number;
  amount: number;
  currency: string;
  inboxUrl: string;
  language: string | null | undefined;
}): ReminderEmailContent {
  const language = resolveReminderLanguage(params.language);
  const copy = COPY[language];
  const quantity = formatUnits(params.unitsCount, params.billingMode, language);
  const amount = formatAmount(params.amount, params.currency, language);

  return {
    subject: copy.subject(params.clientName),
    text: [
      copy.greeting(params.tutorName),
      "",
      copy.intro(params.clientName),
      "",
      `${copy.service}: ${params.offeringTitle}`,
      `${copy.quantity}: ${quantity}`,
      `${copy.amount}: ${amount}`,
      "",
      `${copy.openInbox}: ${params.inboxUrl}`,
      "",
      copy.footer
    ].join("\n"),
    html: renderReminderLayout({
      language,
      previewText: copy.preview(params.clientName),
      title: copy.title,
      emoji: copy.emoji,
      children: [
        `<p style="margin:0 0 8px;font-size:17px;line-height:24px;font-weight:600;color:#141414;">${escapeHtml(copy.greeting(params.tutorName))}</p>`,
        `<p style="margin:0 0 26px;font-size:15px;line-height:24px;color:#3f3f3f;">${escapeHtml(copy.intro(params.clientName))}</p>`,
        '<table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="background:#f6f6f6;border-radius:18px;">',
        '<tr><td style="padding:22px;">',
        `<p style="margin:0 0 16px;font-size:16px;font-weight:700;color:#141414;line-height:22px;">${escapeHtml(params.offeringTitle)}</p>`,
        '<table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%">',
        `<tr><td style="padding:0 0 12px;"><p style="margin:0;font-size:11px;font-weight:600;color:#9f9f9f;text-transform:uppercase;letter-spacing:0.08em;">${escapeHtml(copy.quantity)}</p><p style="margin:4px 0 0;font-size:15px;font-weight:600;color:#141414;">${escapeHtml(quantity)}</p></td></tr>`,
        `<tr><td><p style="margin:0;font-size:11px;font-weight:600;color:#9f9f9f;text-transform:uppercase;letter-spacing:0.08em;">${escapeHtml(copy.amount)}</p><p style="margin:4px 0 0;font-size:22px;font-weight:700;color:#141414;line-height:28px;">${escapeHtml(amount)}</p></td></tr>`,
        "</table>",
        "</td></tr>",
        "</table>",
        renderEmailButton(copy.openInbox, params.inboxUrl)
      ].join(""),
      footer: copy.footer
    })
  };
}

function formatUnits(
  unitsCount: number,
  billingMode: OfferingBillingMode,
  language: LANGUAGE
): string {
  if (language === LANGUAGE.EN) {
    return billingMode === OfferingBillingMode.Subscription
      ? `${unitsCount} ${Math.abs(unitsCount) === 1 ? "day" : "days"}`
      : `${unitsCount} ${Math.abs(unitsCount) === 1 ? "appointment" : "appointments"}`;
  }

  return billingMode === OfferingBillingMode.Subscription
    ? `${unitsCount} ${getDaysWord(unitsCount)}`
    : `${unitsCount} ${getLessonsWord(unitsCount)}`;
}

function formatAmount(amount: number, currency: string, language: LANGUAGE): string {
  const locale = language === LANGUAGE.EN ? "en-US" : "uk-UA";

  try {
    return new Intl.NumberFormat(locale, {
      style: "currency",
      currency,
      maximumFractionDigits: 2
    }).format(amount);
  } catch {
    return `${new Intl.NumberFormat(locale, { maximumFractionDigits: 2 }).format(
      amount
    )} ${currency}`;
  }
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
