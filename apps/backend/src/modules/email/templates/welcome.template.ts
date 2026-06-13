/* eslint-disable quotes */
import { LANGUAGE } from "@verseup/core";
import {
  escapeAttribute,
  escapeHtml,
  renderEmailButton,
  renderReminderLayout,
  resolveReminderLanguage,
  type ReminderEmailContent
} from "./reminders/shared";

const DEMO_URL = "https://calendar.app.google/1HeNS8K357q7ypnh8";
const TELEGRAM_URL = "https://t.me/Verse_Up";
const INSTAGRAM_URL = "https://www.instagram.com/verseup.co/";
const THREADS_URL = "https://www.threads.com/@verseup.co";

const COPY = {
  [LANGUAGE.UK]: {
    subject: "Вітаємо у VerseUp!",
    preview: "Дякуємо, що приєднались до VerseUp.",
    title: "Вітаємо у VerseUp!",
    emoji: "🎉",
    greeting: (displayName: string) => `Привіт, ${displayName}!`,
    intro:
      "Дякуємо, що приєднались до VerseUp — простору, створеного для незалежних спеціалістів, щоб ваша робота залишалася організованою, а час витрачався на головне — на ваших клієнтів.",
    nextSteps:
      "Додайте свої послуги та учнів — і ваш робочий простір буде налаштований саме під вас.",
    question: "До речі — а що саме спонукало вас зареєструватися у VerseUp? Буду радий почути ✨",
    button: "Відкрити VerseUp",
    signOff: "З найкращими побажаннями,",
    signature: "Денис Фундерат",
    role: "Засновник VerseUp",
    ps: "P.S. Шукаєте персональні поради? Запрошую на 1:1 консультацію —",
    psLink: "забронювати зустріч",
    socialIntro: "Приєднуйтесь до нашої спільноти:",
    telegramLabel: "VerseUp Afterclass (Telegram)",
    instagramLabel: "Instagram",
    threadsLabel: "Threads",
    footer:
      "Маєте запитання або ідеї? Просто дайте відповідь на цей лист — я особисто читаю кожне повідомлення."
  },
  [LANGUAGE.EN]: {
    subject: "Welcome to VerseUp!",
    preview: "Thanks for joining VerseUp.",
    title: "Welcome to VerseUp!",
    emoji: "🎉",
    greeting: (displayName: string) => `Hi ${displayName},`,
    intro:
      "Thanks for joining VerseUp — a space built for independent professionals, so your work stays organized and your time goes where it matters most — to your clients.",
    nextSteps: "Add your services and clients to make the workspace truly yours.",
    question: "By the way — what made you sign up for VerseUp? I'd love to hear ✨",
    button: "Open VerseUp",
    signOff: "Best,",
    signature: "Denys Funderat",
    role: "Founder of VerseUp",
    ps: "P.S. Looking for personalized guidance? Feel free to book a 1:1 consultation —",
    psLink: "grab a slot",
    socialIntro: "Join our community:",
    telegramLabel: "VerseUp Afterclass (Telegram)",
    instagramLabel: "Instagram",
    threadsLabel: "Threads",
    footer: "Have questions or ideas? Just reply to this email — I read every message personally."
  }
} as const;

type WelcomeCopy = (typeof COPY)[LANGUAGE];

export function buildWelcomeEmail(params: {
  displayName: string;
  appUrl: string;
  supportEmail: string;
  language?: LANGUAGE;
}): ReminderEmailContent {
  const language = resolveReminderLanguage(params.language);
  const copy = COPY[language];

  return {
    subject: copy.subject,
    text: buildText(copy, params.displayName, params.appUrl),
    html: renderReminderLayout({
      language,
      previewText: copy.preview,
      title: copy.title,
      emoji: copy.emoji,
      children: buildHtml(copy, params.displayName, params.appUrl),
      footer: copy.footer
    })
  };
}

function buildText(copy: WelcomeCopy, displayName: string, appUrl: string): string {
  return [
    copy.greeting(displayName),
    "",
    copy.intro,
    copy.nextSteps,
    "",
    copy.question,
    "",
    `${copy.button}: ${appUrl}`,
    "",
    copy.signOff,
    copy.signature,
    copy.role,
    "",
    `${copy.ps} ${copy.psLink}: ${DEMO_URL}`,
    "",
    copy.socialIntro,
    `• ${copy.telegramLabel}: ${TELEGRAM_URL}`,
    `• ${copy.instagramLabel}: ${INSTAGRAM_URL}`,
    `• ${copy.threadsLabel}: ${THREADS_URL}`,
    "",
    copy.footer
  ].join("\n");
}

function buildHtml(copy: WelcomeCopy, displayName: string, appUrl: string): string {
  const paragraph = (content: string, marginBottom = 12): string =>
    `<p style="margin:0 0 ${marginBottom}px;font-size:15px;line-height:24px;color:#3f3f3f;">${content}</p>`;

  const socialLink = (label: string, href: string): string =>
    `<a href="${escapeAttribute(href)}" style="color:#141414;text-decoration:underline;font-weight:500;">${escapeHtml(label)}</a>`;

  return [
    `<p style="margin:0 0 8px;font-size:17px;line-height:24px;font-weight:600;color:#141414;">${escapeHtml(copy.greeting(displayName))}</p>`,
    paragraph(escapeHtml(copy.intro)),
    paragraph(escapeHtml(copy.nextSteps)),
    paragraph(escapeHtml(copy.question), 0),
    renderEmailButton(copy.button, appUrl),

    // Sign-off
    `<p style="margin:32px 0 0;font-size:15px;line-height:24px;color:#3f3f3f;">${escapeHtml(copy.signOff)}</p>`,
    `<p style="margin:0;font-size:15px;line-height:24px;font-weight:600;color:#141414;">${escapeHtml(copy.signature)}</p>`,
    `<p style="margin:0;font-size:14px;line-height:22px;color:#737373;">${escapeHtml(copy.role)}</p>`,

    // PS
    `<p style="margin:28px 0 0;font-size:14px;line-height:22px;color:#525252;">${escapeHtml(copy.ps)} <a href="${escapeAttribute(DEMO_URL)}" style="color:#141414;text-decoration:underline;font-weight:500;">${escapeHtml(copy.psLink)}</a>.</p>`,

    // Social
    '<table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="margin:28px 0 0;background:#f6f6f6;border-radius:18px;">',
    `<tr><td style="padding:20px 22px;">`,
    `<p style="margin:0 0 10px;font-size:14px;line-height:22px;font-weight:600;color:#141414;">${escapeHtml(copy.socialIntro)}</p>`,
    `<p style="margin:0;font-size:14px;line-height:24px;color:#525252;">`,
    socialLink(copy.telegramLabel, TELEGRAM_URL),
    " &middot; ",
    socialLink(copy.instagramLabel, INSTAGRAM_URL),
    " &middot; ",
    socialLink(copy.threadsLabel, THREADS_URL),
    `</p>`,
    `</td></tr>`,
    `</table>`
  ].join("");
}
