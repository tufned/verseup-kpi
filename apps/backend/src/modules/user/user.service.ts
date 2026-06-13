import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException
} from "@nestjs/common";
import {
  OfferingBillingMode,
  OfferingType,
  setupChecklistStateSchema,
  setupChecklistSummaryDtoSchema,
  testimonialCreateDtoSchema,
  testimonialDtoSchema,
  testimonialUpdateDtoSchema,
  userMapper,
  userUpdateDtoSchema,
  type SetupChecklistItemDto,
  type SetupChecklistMarkDto,
  type SetupChecklistState,
  type SetupChecklistSummaryDto,
  type TestimonialCreateDto,
  type TestimonialDto,
  type TestimonialUpdateDto,
  type UserUpdateDto
} from "@verseup/core";
import { Prisma } from "generated/prisma/client";
import offeringMapperExtend from "../../common/mappers/offering.mapper";
import { PrismaService } from "../../prisma/prisma.service";
import { sanitizePublicSlug } from "../auth/utils/auth-user-service.utils";

@Injectable()
export class UserService {
  constructor(private readonly prisma: PrismaService) {}

  async getMyProfile(userId: number) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: { appAccess: true }
    });

    if (!user) {
      throw new NotFoundException("User not found");
    }

    return userMapper.toDTO(user);
  }

  async updateMyProfile(userId: number, payload: UserUpdateDto) {
    const currentUser = await this.prisma.user.findUnique({
      where: { id: userId }
    });

    if (!currentUser) {
      throw new NotFoundException("User not found");
    }

    const normalizedPayload = this.normalizePayload(
      userUpdateDtoSchema.parse(userMapper.toUpdateDTO(payload))
    );

    if (normalizedPayload.publicSlug) {
      const existingUser = await this.prisma.user.findUnique({
        where: { publicSlug: normalizedPayload.publicSlug }
      });

      if (existingUser && existingUser.id !== currentUser.id) {
        throw new ConflictException("Public slug is already taken");
      }
    }

    const user = await this.prisma.user.update({
      where: { id: currentUser.id },
      data: normalizedPayload,
      include: { appAccess: true }
    });

    if (normalizedPayload.currency && normalizedPayload.currency !== currentUser.currency) {
      await this.prisma.offering.updateMany({
        where: { userId: currentUser.id },
        data: { currency: normalizedPayload.currency }
      });
    }

    return userMapper.toDTO(user);
  }

  async completeMyOnboarding(userId: number) {
    const currentUser = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { id: true }
    });

    if (!currentUser) {
      throw new NotFoundException("User not found");
    }

    const user = await this.prisma.user.update({
      where: { id: userId },
      data: { onboardingCompleted: true },
      include: { appAccess: true }
    });

    return userMapper.toDTO(user);
  }

  async getMySetupChecklist(userId: number): Promise<SetupChecklistSummaryDto> {
    const context = await this.getSetupChecklistContext(userId);

    return this.buildSetupChecklistSummary(context);
  }

  async markMySetupChecklistAction(
    userId: number,
    payload: SetupChecklistMarkDto
  ): Promise<SetupChecklistSummaryDto> {
    const currentUser = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, setupChecklist: true }
    });

    if (!currentUser) {
      throw new NotFoundException("User not found");
    }

    const currentState = setupChecklistStateSchema.parse(currentUser.setupChecklist);
    const nextState = setupChecklistStateSchema.parse({
      ...currentState,
      ...(payload.action === "dismissSetupChecklist"
        ? { dismissed: true }
        : { [payload.action]: true })
    });

    await this.prisma.user.update({
      where: { id: userId },
      data: {
        setupChecklist: nextState as Prisma.InputJsonObject
      }
    });

    return this.getMySetupChecklist(userId);
  }

  async getPublicProfile(publicSlug: string) {
    const user = await this.prisma.user.findUnique({
      where: {
        publicSlug: sanitizePublicSlug(publicSlug)
      },
      include: {
        appAccess: true,
        testimonials: {
          orderBy: [{ createdAt: "desc" }, { id: "desc" }]
        },
        offerings: {
          where: { isActive: true, deletedAt: null },
          orderBy: [{ createdAt: "asc" }, { id: "asc" }]
        }
      }
    });

    if (!user || !user.isPublicProfileEnabled) {
      throw new NotFoundException("Profile not found");
    }

    const { offerings, testimonials, ...profile } = user;

    return {
      user: userMapper.toPublicDTO(profile),
      offerings: offerings.map((offering) => offeringMapperExtend.toDTO(offering)),
      testimonials: testimonials.map((testimonial) => testimonialDtoSchema.parse(testimonial))
    };
  }

  async getMyTestimonials(userId: number): Promise<TestimonialDto[]> {
    const testimonials = await this.prisma.testimonial.findMany({
      where: { userId },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }]
    });

    return testimonials.map((testimonial) => testimonialDtoSchema.parse(testimonial));
  }

  async createMyTestimonial(
    userId: number,
    payload: TestimonialCreateDto
  ): Promise<TestimonialDto> {
    const dto = testimonialCreateDtoSchema.parse(payload);
    const testimonial = await this.prisma.testimonial.create({
      data: {
        userId,
        authorName: dto.authorName.trim(),
        contact: this.normalizeOptionalText(dto.contact),
        content: dto.content.trim()
      }
    });

    return testimonialDtoSchema.parse(testimonial);
  }

  async updateMyTestimonial(
    userId: number,
    testimonialId: number,
    payload: TestimonialUpdateDto
  ): Promise<TestimonialDto> {
    const existingTestimonial = await this.prisma.testimonial.findFirst({
      where: { id: testimonialId, userId },
      select: { id: true }
    });

    if (!existingTestimonial) {
      throw new NotFoundException("Testimonial not found");
    }

    const dto = testimonialUpdateDtoSchema.parse(payload);
    const testimonial = await this.prisma.testimonial.update({
      where: { id: existingTestimonial.id },
      data: {
        ...(dto.authorName !== undefined ? { authorName: dto.authorName.trim() } : {}),
        ...(dto.contact !== undefined ? { contact: this.normalizeOptionalText(dto.contact) } : {}),
        ...(dto.content !== undefined ? { content: dto.content.trim() } : {})
      }
    });

    return testimonialDtoSchema.parse(testimonial);
  }

  async deleteMyTestimonial(userId: number, testimonialId: number): Promise<void> {
    const result = await this.prisma.testimonial.deleteMany({
      where: { id: testimonialId, userId }
    });

    if (result.count === 0) {
      throw new NotFoundException("Testimonial not found");
    }
  }

  private async getSetupChecklistContext(userId: number) {
    const [user, groupOffering, group, client, appointment] = await Promise.all([
      this.prisma.user.findUnique({
        where: { id: userId },
        select: {
          publicSlug: true,
          setupChecklist: true
        }
      }),
      this.prisma.offering.findFirst({
        where: {
          userId,
          isActive: true,
          deletedAt: null,
          type: OfferingType.Group,
          billingMode: OfferingBillingMode.Package
        },
        select: { id: true },
        orderBy: [{ createdAt: "asc" }, { id: "asc" }]
      }),
      this.prisma.clientGroup.findFirst({
        where: {
          userId,
          offeringId: { not: null }
        },
        select: { id: true },
        orderBy: [{ createdAt: "asc" }, { id: "asc" }]
      }),
      this.prisma.client.findFirst({
        where: {
          userId,
          archivedAt: null
        },
        select: {
          id: true,
          publicToken: true
        },
        orderBy: [{ createdAt: "asc" }, { id: "asc" }]
      }),
      this.prisma.appointment.findFirst({
        where: { userId },
        select: { id: true },
        orderBy: [{ createdAt: "desc" }, { id: "desc" }]
      })
    ]);

    if (!user) {
      throw new NotFoundException("User not found");
    }

    return {
      state: setupChecklistStateSchema.parse(user.setupChecklist),
      targets: {
        userPublicSlug: user.publicSlug,
        groupOfferingId: groupOffering?.id ?? null,
        groupId: group?.id ?? null,
        clientId: client?.id ?? null,
        clientPublicToken: client?.publicToken ?? null,
        appointmentId: appointment?.id ?? null
      }
    };
  }

  private buildSetupChecklistSummary(context: {
    state: SetupChecklistState;
    targets: SetupChecklistSummaryDto["targets"];
  }): SetupChecklistSummaryDto {
    const { state, targets } = context;
    const hasClient = targets.clientId !== null;
    const hasAppointment = targets.appointmentId !== null;
    const items: SetupChecklistItemDto[] = [
      {
        id: "reviewPublicProfile",
        done: state.reviewPublicProfile === true
      },
      ...(targets.groupOfferingId !== null
        ? [
            {
              id: "addGroup" as const,
              done: targets.groupId !== null
            }
          ]
        : []),
      {
        id: "addClient",
        done: hasClient
      },
      {
        id: "createAppointment",
        done: hasAppointment
      },
      {
        id: "reviewClientPublicPage",
        done: hasClient && state.reviewClientPublicPage === true
      },
      {
        id: "shareClientPublicPage",
        done: hasClient && state.shareClientPublicPage === true
      },
      {
        id: "reviewAppointment",
        done: hasAppointment && state.reviewAppointment === true
      }
    ];

    return setupChecklistSummaryDtoSchema.parse({
      items,
      completedCount: items.filter((item) => item.done).length,
      totalCount: items.length,
      dismissed: state.dismissed === true,
      targets
    });
  }

  private normalizePayload(payload: UserUpdateDto): UserUpdateDto {
    const normalizedPayload: UserUpdateDto = {};

    if (payload.displayName !== undefined) {
      const displayName = payload.displayName.trim();

      if (!displayName) {
        throw new BadRequestException("Display name is required");
      }

      normalizedPayload.displayName = displayName;
    }

    if (payload.language !== undefined) {
      normalizedPayload.language = payload.language;
    }

    if (payload.currency !== undefined) {
      normalizedPayload.currency = payload.currency;
    }

    if (payload.timeZone !== undefined) {
      normalizedPayload.timeZone = payload.timeZone.trim();
    }

    if (payload.publicSlug !== undefined) {
      const publicSlug = sanitizePublicSlug(payload.publicSlug);

      if (!publicSlug) {
        throw new BadRequestException("Public slug is required");
      }

      normalizedPayload.publicSlug = publicSlug;
    }

    if (payload.isPublicProfileEnabled !== undefined) {
      normalizedPayload.isPublicProfileEnabled = payload.isPublicProfileEnabled;
    }

    if (payload.bio !== undefined) {
      normalizedPayload.bio = this.normalizeOptionalText(payload.bio);
    }

    if (payload.avatarUrl !== undefined) {
      normalizedPayload.avatarUrl = this.normalizeOptionalText(payload.avatarUrl);
    }

    for (const field of ["telegram", "instagram", "whatsapp", "threads", "tiktok"] as const) {
      if (payload[field] !== undefined) {
        normalizedPayload[field] = this.normalizeOptionalText(payload[field]);
      }
    }

    if (payload.onboardingReferralSource !== undefined) {
      normalizedPayload.onboardingReferralSource = this.normalizeOptionalText(
        payload.onboardingReferralSource
      );
    }

    if (payload.paymentInstructions !== undefined) {
      normalizedPayload.paymentInstructions = this.normalizeOptionalText(
        payload.paymentInstructions
      );
    }

    if (payload.cancellationPolicyHours !== undefined) {
      normalizedPayload.cancellationPolicyHours = payload.cancellationPolicyHours;
    }

    if (payload.workingHours !== undefined) {
      normalizedPayload.workingHours = payload.workingHours;
    }

    if (payload.workingHourOverrides !== undefined) {
      normalizedPayload.workingHourOverrides = payload.workingHourOverrides;
    }

    if (payload.clientRescheduleNoticeHours !== undefined) {
      normalizedPayload.clientRescheduleNoticeHours = payload.clientRescheduleNoticeHours;
    }

    if (payload.appointmentGapMinutes !== undefined) {
      normalizedPayload.appointmentGapMinutes = payload.appointmentGapMinutes;
    }

    return normalizedPayload;
  }

  private normalizeOptionalText(value: string | null): string | null {
    if (value === null) {
      return null;
    }

    const normalizedValue = value.trim();

    return normalizedValue.length > 0 ? normalizedValue : null;
  }
}
