import { Injectable } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { Resend, type Attachment } from "resend";
import {
  EMAIL_TEXTMARK_ATTACHMENT,
  EMAIL_TEXTMARK_CID_SRC,
  EMAIL_TEXTMARK_CONTENT_ID
} from "./email-assets";

export interface SendEmailParams {
  to: string | string[];
  subject: string;
  html: string;
  text: string;
  replyTo?: string;
  attachments?: Attachment[];
}

@Injectable()
export class EmailService {
  private readonly fromEmail: string | undefined;
  private readonly resend: Resend | null;

  constructor(private readonly configService: ConfigService) {
    const apiKey = this.configService.get<string>("resendApiKey");
    this.fromEmail = this.configService.get<string>("resendFromEmail");
    this.resend = apiKey ? new Resend(apiKey) : null;
  }

  async send(params: SendEmailParams): Promise<string | null> {
    if (!this.resend || !this.fromEmail) {
      throw new Error("Resend is not configured");
    }

    const attachments = this.resolveAttachments(params);

    const response = await this.resend.emails.send({
      from: `VerseUp <${this.fromEmail}>`,
      to: params.to,
      subject: params.subject,
      html: params.html,
      text: params.text,
      ...(params.replyTo ? { replyTo: params.replyTo } : {}),
      ...(attachments.length > 0 ? { attachments } : {})
    });

    if (response.error) {
      throw new Error(`Resend email failed: ${JSON.stringify(response.error)}`);
    }

    return response.data?.id ?? null;
  }

  private resolveAttachments(params: SendEmailParams): Attachment[] {
    const attachments = params.attachments ?? [];

    if (!params.html.includes(EMAIL_TEXTMARK_CID_SRC)) {
      return attachments;
    }

    if (attachments.some((attachment) => attachment.contentId === EMAIL_TEXTMARK_CONTENT_ID)) {
      return attachments;
    }

    return [EMAIL_TEXTMARK_ATTACHMENT, ...attachments];
  }
}
