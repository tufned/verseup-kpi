/* eslint-disable quotes */
import { LANGUAGE } from "@verseup/core";
import {
  escapeHtml,
  renderEmailButton,
  renderReminderLayout,
  resolveReminderLanguage,
  type ReminderEmailContent
} from "../reminders/shared";

export type AppointmentEmailAction = "scheduled" | "cancelled" | "rescheduled" | "reminder";

export interface AppointmentEmailDetails {
  topic: string;
  offeringTitle: string;
  startsAt: Date;
  endsAt: Date;
  replacementStartsAt?: Date | null;
  replacementEndsAt?: Date | null;
}

const MINUTE_MS = 60 * 1000;
const HOUR_MINUTES = 60;
const HOUR_MS = HOUR_MINUTES * MINUTE_MS;

const CLIENT_COPY = {
  [LANGUAGE.UK]: {
    cancelledSubject: "Заняття скасовано",
    rescheduledSubject: "Заняття перенесено",
    reminderSubject: (leadTime: string) => `Заняття починається ${leadTime}`,
    cancelledTitle: "Заняття скасовано",
    cancelledEmoji: "❌",
    rescheduledTitle: "Заняття перенесено",
    rescheduledEmoji: "🔄",
    reminderTitle: "Заняття вже скоро",
    reminderEmoji: "📅",
    greeting: (name: string) => `Привіт, ${name}!`,
    cancelledIntro: (tutorName: string) =>
      `Повідомляємо, що ${tutorName} скасував ваше заняття. Деталі — нижче.`,
    rescheduledIntro: (tutorName: string) =>
      `Повідомляємо, що ${tutorName} переніс ваше заняття на новий час. Деталі — нижче.`,
    reminderIntro: (tutorName: string, leadTime: string) =>
      `Нагадуємо: заняття з ${tutorName} починається ${leadTime}.`,
    originalTime: "Попередній час",
    newTime: "Новий час",
    time: "Час",
    service: "Послуга",
    openAppointment: "Відкрити заняття",
    footer: "Лист надіслано автоматично за допомогою VerseUp."
  },
  [LANGUAGE.EN]: {
    cancelledSubject: "Appointment cancelled",
    rescheduledSubject: "Appointment rescheduled",
    reminderSubject: (leadTime: string) => `Appointment starts ${leadTime}`,
    cancelledTitle: "Appointment cancelled",
    cancelledEmoji: "❌",
    rescheduledTitle: "Appointment rescheduled",
    rescheduledEmoji: "🔄",
    reminderTitle: "Your appointment is coming up",
    reminderEmoji: "📅",
    greeting: (name: string) => `Hi, ${name}!`,
    cancelledIntro: (tutorName: string) =>
      `Just letting you know that ${tutorName} cancelled your appointment. Details are below.`,
    rescheduledIntro: (tutorName: string) =>
      `Just letting you know that ${tutorName} rescheduled your appointment. Details are below.`,
    reminderIntro: (tutorName: string, leadTime: string) =>
      `Heads up — your appointment with ${tutorName} starts ${leadTime}.`,
    originalTime: "Previous time",
    newTime: "New time",
    time: "Time",
    service: "Service",
    openAppointment: "View appointment",
    footer: "This is an automated message from VerseUp."
  }
} as const;

const TUTOR_COPY = {
  scheduledSubject: (clientName: string) => `${clientName} booked a new appointment`,
  cancelledSubject: (clientName: string) => `${clientName} cancelled an appointment`,
  rescheduledSubject: (clientName: string) => `${clientName} rescheduled an appointment`,
  scheduledTitle: "New appointment booked",
  scheduledEmoji: "📅",
  cancelledTitle: "Appointment cancelled by client",
  cancelledEmoji: "❌",
  rescheduledTitle: "Appointment rescheduled by client",
  rescheduledEmoji: "🔄",
  greeting: (name: string) => `Hi, ${name}!`,
  scheduledIntro: (clientName: string) =>
    `${clientName} booked a new appointment from their client page. Details are below.`,
  cancelledIntro: (clientName: string) =>
    `${clientName} cancelled an appointment from their client page. Details are below.`,
  rescheduledIntro: (clientName: string) =>
    `${clientName} rescheduled an appointment from their client page. Details are below.`,
  originalTime: "Previous time",
  newTime: "New time",
  time: "Time",
  service: "Service",
  openAppointment: "Open in VerseUp",
  footer: "This is an automated message from VerseUp. Manage everything inside the app."
} as const;

export function buildClientAppointmentChangedByTutorEmail(params: {
  action: Extract<AppointmentEmailAction, "cancelled" | "rescheduled">;
  clientName: string;
  tutorName: string;
  language: string | null | undefined;
  appointment: AppointmentEmailDetails;
  appointmentUrl: string;
  timeZone: string;
}): ReminderEmailContent {
  const language = resolveReminderLanguage(params.language);
  const copy = CLIENT_COPY[language];
  const isRescheduled = params.action === "rescheduled";
  const subject = isRescheduled ? copy.rescheduledSubject : copy.cancelledSubject;
  const title = isRescheduled ? copy.rescheduledTitle : copy.cancelledTitle;
  const emoji = isRescheduled ? copy.rescheduledEmoji : copy.cancelledEmoji;
  const intro = isRescheduled
    ? copy.rescheduledIntro(params.tutorName)
    : copy.cancelledIntro(params.tutorName);

  return renderAppointmentEmail({
    language,
    subject,
    title,
    emoji,
    greeting: copy.greeting(params.clientName),
    intro,
    appointment: params.appointment,
    appointmentUrl: params.appointmentUrl,
    buttonLabel: copy.openAppointment,
    footer: copy.footer,
    labels: {
      service: copy.service,
      time: copy.time,
      originalTime: copy.originalTime,
      newTime: copy.newTime
    },
    timeZone: params.timeZone
  });
}

export function buildClientAppointmentReminderEmail(params: {
  clientName: string;
  tutorName: string;
  language: string | null | undefined;
  appointment: AppointmentEmailDetails;
  appointmentUrl: string;
  timeZone: string;
  now?: Date;
}): ReminderEmailContent {
  const language = resolveReminderLanguage(params.language);
  const copy = CLIENT_COPY[language];
  const leadTime = formatReminderLeadTime(params.appointment.startsAt, params.now, language);

  return renderAppointmentEmail({
    language,
    subject: copy.reminderSubject(leadTime),
    title: copy.reminderTitle,
    emoji: copy.reminderEmoji,
    greeting: copy.greeting(params.clientName),
    intro: copy.reminderIntro(params.tutorName, leadTime),
    appointment: params.appointment,
    appointmentUrl: params.appointmentUrl,
    buttonLabel: copy.openAppointment,
    footer: copy.footer,
    labels: {
      service: copy.service,
      time: copy.time,
      originalTime: copy.originalTime,
      newTime: copy.newTime
    },
    timeZone: params.timeZone
  });
}

export function buildTutorAppointmentChangedByClientEmail(params: {
  action: Extract<AppointmentEmailAction, "scheduled" | "cancelled" | "rescheduled">;
  tutorName: string;
  clientName: string;
  appointment: AppointmentEmailDetails;
  appointmentUrl: string;
  timeZone: string;
}): ReminderEmailContent {
  const copyByAction = {
    scheduled: {
      subject: TUTOR_COPY.scheduledSubject(params.clientName),
      title: TUTOR_COPY.scheduledTitle,
      emoji: TUTOR_COPY.scheduledEmoji,
      intro: TUTOR_COPY.scheduledIntro(params.clientName)
    },
    cancelled: {
      subject: TUTOR_COPY.cancelledSubject(params.clientName),
      title: TUTOR_COPY.cancelledTitle,
      emoji: TUTOR_COPY.cancelledEmoji,
      intro: TUTOR_COPY.cancelledIntro(params.clientName)
    },
    rescheduled: {
      subject: TUTOR_COPY.rescheduledSubject(params.clientName),
      title: TUTOR_COPY.rescheduledTitle,
      emoji: TUTOR_COPY.rescheduledEmoji,
      intro: TUTOR_COPY.rescheduledIntro(params.clientName)
    }
  } as const;
  const copy = copyByAction[params.action];

  return renderAppointmentEmail({
    language: LANGUAGE.EN,
    subject: copy.subject,
    title: copy.title,
    emoji: copy.emoji,
    greeting: TUTOR_COPY.greeting(params.tutorName),
    intro: copy.intro,
    appointment: params.appointment,
    appointmentUrl: params.appointmentUrl,
    buttonLabel: TUTOR_COPY.openAppointment,
    footer: TUTOR_COPY.footer,
    labels: {
      service: TUTOR_COPY.service,
      time: TUTOR_COPY.time,
      originalTime: TUTOR_COPY.originalTime,
      newTime: TUTOR_COPY.newTime
    },
    timeZone: params.timeZone
  });
}

function renderAppointmentEmail(params: {
  language: LANGUAGE;
  subject: string;
  title: string;
  emoji: string;
  greeting: string;
  intro: string;
  appointment: AppointmentEmailDetails;
  appointmentUrl: string;
  buttonLabel: string;
  footer: string;
  labels: {
    service: string;
    time: string;
    originalTime: string;
    newTime: string;
  };
  timeZone: string;
}): ReminderEmailContent {
  const originalTime = formatRange(
    params.appointment.startsAt,
    params.appointment.endsAt,
    params.language,
    params.timeZone
  );
  const replacementTime =
    params.appointment.replacementStartsAt && params.appointment.replacementEndsAt
      ? formatRange(
          params.appointment.replacementStartsAt,
          params.appointment.replacementEndsAt,
          params.language,
          params.timeZone
        )
      : null;
  const timeRows = replacementTime
    ? [
        `${params.labels.originalTime}: ${originalTime}`,
        `${params.labels.newTime}: ${replacementTime}`
      ]
    : [`${params.labels.time}: ${originalTime}`];

  return {
    subject: params.subject,
    text: [
      params.greeting,
      "",
      params.intro,
      "",
      params.appointment.topic,
      `${params.labels.service}: ${params.appointment.offeringTitle}`,
      ...timeRows,
      "",
      `${params.buttonLabel}: ${params.appointmentUrl}`,
      "",
      params.footer
    ].join("\n"),
    html: renderReminderLayout({
      language: params.language,
      previewText: params.intro,
      title: params.title,
      emoji: params.emoji,
      children: [
        `<p style="margin:0 0 8px;font-size:17px;line-height:24px;font-weight:600;color:#141414;">${escapeHtml(params.greeting)}</p>`,
        `<p style="margin:0 0 26px;font-size:15px;line-height:24px;color:#3f3f3f;">${escapeHtml(params.intro)}</p>`,
        '<table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="background:#f6f6f6;border-radius:18px;">',
        '<tr><td style="padding:22px;">',
        `<p style="margin:0 0 16px;font-size:16px;font-weight:700;color:#141414;line-height:22px;">${escapeHtml(params.appointment.topic)}</p>`,
        '<table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%">',
        `<tr><td style="padding:0 0 12px;"><p style="margin:0;font-size:11px;font-weight:600;color:#9f9f9f;text-transform:uppercase;letter-spacing:0.08em;">${escapeHtml(params.labels.service)}</p><p style="margin:4px 0 0;font-size:14px;font-weight:600;color:#141414;">${escapeHtml(params.appointment.offeringTitle)}</p></td></tr>`,
        replacementTime
          ? `<tr><td style="padding:0 0 12px;"><p style="margin:0;font-size:11px;font-weight:600;color:#9f9f9f;text-transform:uppercase;letter-spacing:0.08em;">${escapeHtml(params.labels.originalTime)}</p><p style="margin:4px 0 0;font-size:14px;font-weight:600;color:#737373;text-decoration:line-through;">${escapeHtml(originalTime)}</p></td></tr><tr><td><p style="margin:0;font-size:11px;font-weight:600;color:#9f9f9f;text-transform:uppercase;letter-spacing:0.08em;">${escapeHtml(params.labels.newTime)}</p><p style="margin:4px 0 0;font-size:14px;font-weight:600;color:#141414;">${escapeHtml(replacementTime)}</p></td></tr>`
          : `<tr><td><p style="margin:0;font-size:11px;font-weight:600;color:#9f9f9f;text-transform:uppercase;letter-spacing:0.08em;">${escapeHtml(params.labels.time)}</p><p style="margin:4px 0 0;font-size:14px;font-weight:600;color:#141414;">${escapeHtml(originalTime)}</p></td></tr>`,
        "</table>",
        "</td></tr>",
        "</table>",
        renderEmailButton(params.buttonLabel, params.appointmentUrl)
      ].join(""),
      footer: params.footer
    })
  };
}

function formatRange(startsAt: Date, endsAt: Date, language: LANGUAGE, timeZone: string): string {
  const locale = language === LANGUAGE.EN ? "en-US" : "uk-UA";
  const date = new Intl.DateTimeFormat(locale, {
    dateStyle: "medium",
    timeZone
  }).format(startsAt);
  const timeFormatter = new Intl.DateTimeFormat(locale, {
    hour: "2-digit",
    minute: "2-digit",
    timeZone
  });

  return `${date}, ${timeFormatter.format(startsAt)}–${timeFormatter.format(endsAt)}`;
}

function formatReminderLeadTime(startsAt: Date, now = new Date(), language: LANGUAGE): string {
  const millisecondsUntilStart = Math.max(0, startsAt.getTime() - now.getTime());

  if (millisecondsUntilStart <= 0) {
    return language === LANGUAGE.EN ? "now" : "зараз";
  }

  if (millisecondsUntilStart < HOUR_MS) {
    const minutesUntilStart = Math.ceil(millisecondsUntilStart / MINUTE_MS);

    return language === LANGUAGE.EN
      ? `in ${minutesUntilStart} ${minutesUntilStart === 1 ? "minute" : "minutes"}`
      : `за ${minutesUntilStart} ${getUkrainianMinuteWord(minutesUntilStart)}`;
  }

  const hoursUntilStart = Math.ceil(millisecondsUntilStart / HOUR_MS);

  return language === LANGUAGE.EN
    ? `in ${hoursUntilStart} ${hoursUntilStart === 1 ? "hour" : "hours"}`
    : `за ${hoursUntilStart} ${getUkrainianHourWord(hoursUntilStart)}`;
}

function getUkrainianMinuteWord(value: number): string {
  const absoluteValue = Math.abs(value);
  const lastDigit = absoluteValue % 10;
  const lastTwoDigits = absoluteValue % 100;

  if (lastDigit === 1 && lastTwoDigits !== 11) {
    return "хвилину";
  }

  if (lastDigit >= 2 && lastDigit <= 4 && (lastTwoDigits < 12 || lastTwoDigits > 14)) {
    return "хвилини";
  }

  return "хвилин";
}

function getUkrainianHourWord(value: number): string {
  const absoluteValue = Math.abs(value);
  const lastDigit = absoluteValue % 10;
  const lastTwoDigits = absoluteValue % 100;

  if (lastDigit === 1 && lastTwoDigits !== 11) {
    return "годину";
  }

  if (lastDigit >= 2 && lastDigit <= 4 && (lastTwoDigits < 12 || lastTwoDigits > 14)) {
    return "години";
  }

  return "годин";
}
