import { Injectable, NotFoundException } from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";
import { EmailService } from "../email/email.service";

const SUPPORT_EMAIL = "support@verseup.co";

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

@Injectable()
export class FeedbackService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly emailService: EmailService
  ) {}

  async sendFeedback(userId: number, message: string): Promise<void> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { email: true, displayName: true }
    });

    if (!user) {
      throw new NotFoundException("User not found");
    }

    const displayName = user.displayName ?? "Unknown user";
    const subject = `VerseUp feedback from ${displayName}`;

    const text = [`From: ${displayName} <${user.email}>`, "", message].join("\n");

    const html = [
      `<p><strong>From:</strong> ${escapeHtml(displayName)} &lt;${escapeHtml(user.email)}&gt;</p>`,
      `<p style="white-space: pre-wrap;">${escapeHtml(message)}</p>`
    ].join("");

    await this.emailService.send({
      to: SUPPORT_EMAIL,
      subject,
      html,
      text,
      replyTo: user.email
    });
  }
}
