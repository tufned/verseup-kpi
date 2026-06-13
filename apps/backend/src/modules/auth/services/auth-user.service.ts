import { ConflictException, Injectable, Logger } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { AuthProvider, LANGUAGE, SUPPORT_EMAIL, type GoogleIdentity } from "@verseup/core";
import type { User } from "generated/prisma/client";
import { normalizeGoogleEmail } from "../../../common/utils/google-identity";
import { PrismaService } from "../../../prisma/prisma.service";
import { buildDisplayName, generateUniquePublicSlug } from "../utils/auth-user-service.utils";
import { buildInitialAppAccessData } from "../../app-access/app-access.utils";
import { EmailService } from "../../email/email.service";
import { buildWelcomeEmail } from "../../email/templates/welcome.template";

@Injectable()
export class AuthUserService {
  private readonly logger = new Logger(AuthUserService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly emailService: EmailService,
    private readonly configService: ConfigService
  ) {}

  async ensureUserForGoogleIdentity(identity: GoogleIdentity): Promise<User> {
    const email = normalizeGoogleEmail(identity.email);

    if (!email) {
      throw new ConflictException("Google account email is required");
    }

    const userByGoogleSub = await this.prisma.user.findUnique({
      where: { googleSub: identity.sub }
    });

    if (userByGoogleSub) {
      return userByGoogleSub;
    }

    const userByEmail = await this.prisma.user.findUnique({
      where: { email }
    });

    if (userByEmail) {
      if (userByEmail.googleSub && userByEmail.googleSub !== identity.sub) {
        throw new ConflictException("Google account is already linked to another user");
      }

      return this.prisma.user.update({
        where: { id: userByEmail.id },
        data: {
          googleSub: identity.sub,
          authProvider: AuthProvider.Google
        }
      });
    }

    const displayName = buildDisplayName(identity.name, email);

    const appAccessStartedAt = new Date();

    const createdUser = await this.prisma.user.create({
      data: {
        email,
        googleSub: identity.sub,
        displayName,
        avatarUrl: identity.picture,
        publicSlug: await generateUniquePublicSlug(this.prisma, displayName),
        authProvider: AuthProvider.Google,
        onboardingCompleted: false,
        appAccess: {
          create: buildInitialAppAccessData(appAccessStartedAt)
        }
      }
    });

    await this.sendWelcomeEmail(createdUser);

    return createdUser;
  }

  private async sendWelcomeEmail(user: User): Promise<void> {
    const frontendUrl = this.configService.get<string>("frontendUrl");

    if (!frontendUrl) {
      this.logger.warn("FRONTEND_URL is not configured; skipping welcome email");
      return;
    }

    try {
      const email = buildWelcomeEmail({
        displayName: user.displayName,
        appUrl: frontendUrl,
        supportEmail: SUPPORT_EMAIL,
        language: user.language as LANGUAGE
      });

      await this.emailService.send({
        to: user.email,
        subject: email.subject,
        html: email.html,
        text: email.text,
        replyTo: SUPPORT_EMAIL
      });
    } catch (error) {
      this.logger.error(
        `Failed to send welcome email to ${user.email}`,
        error instanceof Error ? error.stack : undefined
      );
    }
  }
}
