/* eslint-disable quotes */
import { LANGUAGE } from "@verseup/core";
import { EMAIL_TEXTMARK_CID_SRC } from "../../email-assets";

export interface ReminderEmailContent {
  subject: string;
  html: string;
  text: string;
}

export function resolveReminderLanguage(language: string | null | undefined): LANGUAGE {
  return language === LANGUAGE.EN ? LANGUAGE.EN : LANGUAGE.UK;
}

export function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll(String.fromCharCode(34), "&quot;")
    .replaceAll(String.fromCharCode(39), "&#039;");
}

export function escapeAttribute(value: string): string {
  return escapeHtml(value);
}

export function renderEmailButton(label: string, href: string): string {
  return `<table role="presentation" border="0" cellpadding="0" cellspacing="0" style="margin:28px 0 0;"><tr><td style="border-radius:14px;background:#141414;"><a href="${escapeAttribute(href)}" style="display:inline-block;border-radius:14px;background:#141414;color:#ffffff;font-size:15px;font-weight:600;line-height:1;text-decoration:none;padding:15px 26px;">${escapeHtml(label)}</a></td></tr></table>`;
}

function renderTextmarkImage(): string {
  return `<img src="${EMAIL_TEXTMARK_CID_SRC}" width="116" height="24" alt="VerseUp" style="display:block;width:116px;height:24px;border:0;outline:none;text-decoration:none;">`;
}

export function renderReminderLayout(params: {
  language: LANGUAGE;
  previewText: string;
  title: string;
  emoji?: string;
  children: string;
  footer: string;
}): string {
  const htmlLanguage = params.language === LANGUAGE.EN ? "en" : "uk";
  const emoji = params.emoji ?? "";

  return [
    "<!doctype html>",
    `<html lang="${htmlLanguage}">`,
    "<head>",
    '<meta charset="utf-8">',
    '<meta name="viewport" content="width=device-width,initial-scale=1">',
    "<title>VerseUp</title>",
    "</head>",
    "<body style=\"margin:0;padding:0;background:#ffffff;color:#141414;font-family:Inter,-apple-system,BlinkMacSystemFont,'Segoe UI',Arial,sans-serif;\">",
    `<div style="display:none;max-height:0;overflow:hidden;opacity:0;">${escapeHtml(params.previewText)}&nbsp;&#8203;&#847;&#847;</div>`,
    '<table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="background:#ffffff;">',
    '<tr><td align="center" style="padding:48px 24px;">',
    '<table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="max-width:520px;">',

    // Emoji
    emoji
      ? `<tr><td style="padding-bottom:16px;"><div style="font-size:40px;line-height:1;">${emoji}</div></td></tr>`
      : "",

    // Title
    `<tr><td style="padding-bottom:18px;"><h1 style="margin:0;font-size:30px;line-height:38px;font-weight:700;color:#141414;letter-spacing:-0.5px;">${escapeHtml(params.title)}</h1></td></tr>`,

    // Body content
    '<tr><td style="font-size:15px;line-height:24px;color:#3f3f3f;">',
    params.children,
    "</td></tr>",

    // Footer
    '<tr><td style="padding-top:56px;">',
    `<p style="margin:0;font-size:13px;line-height:20px;color:#a3a3a3;">${escapeHtml(params.footer)}</p>`,
    "</td></tr>",

    '<tr><td align="center" style="padding-top:28px;">',
    '<table role="presentation" border="0" cellpadding="0" cellspacing="0" align="center">',
    "<tr><td>",
    renderTextmarkImage(),
    "</td></tr>",
    "</table>",
    "</td></tr>",

    "</table>",
    "</td></tr>",
    "</table>",
    "</body>",
    "</html>"
  ].join("");
}
