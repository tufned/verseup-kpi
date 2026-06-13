import { createHash } from "node:crypto";
import {
  ConflictException,
  Injectable,
  NotFoundException,
  UnauthorizedException
} from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { JwtService } from "@nestjs/jwt";
import {
  balanceTransactionMapper,
  clientMapper,
  clientCreateDtoSchema,
  accessTokenPayloadSchema,
  publicOfferingClientRequestDtoSchema,
  clientUpdateDtoSchema,
  publicClientUpdateDtoSchema,
  Currency,
  NotificationType,
  OfferingBillingMode,
  type ClientBalanceHistoryItemDto,
  type ClientDetailDto,
  type ClientCreateDto,
  type ClientDto,
  type ClientUpdateDto,
  type PublicClientAccessCodeDto,
  type PublicClientAccessDto,
  type PublicClientCheckoutDto,
  type PublicOfferingClientRequestDto,
  type PublicOfferingClientRequestResultDto,
  type PublicClientUpdateDto,
  type PublicClientDto
} from "@verseup/core";
import { Prisma } from "generated/prisma/client";
import type { Request, Response } from "express";
import clientMapperExtend, {
  clientPublicInclude,
  type ClientPublic,
  clientWithOfferingDetailsInclude,
  clientWithOfferingsInclude
} from "../../common/mappers/client.mapper";
import { PrismaService } from "../../prisma/prisma.service";
import {
  generatePublicAccessCode,
  generatePublicToken,
  resolvePublicTokenLookup,
  toPublicTokenSlug
} from "../../common/utils/generate-public-token";
import { sanitizePublicSlug } from "../auth/utils/auth-user-service.utils";
import {
  assertClientOwnership,
  assertOfferingsOwned,
  assertStaffOwned,
  pickClientProfile,
  requireClient,
  syncClientOfferings
} from "./client.helpers";

const CLIENT_PUBLIC_ACCESS_COOKIE_NAME = "client_public_access";
const CLIENT_PUBLIC_ACCESS_COOKIE_MAX_AGE_MS = 20 * 365 * 24 * 60 * 60 * 1000;
const CLIENT_PUBLIC_ACCESS_PAYLOAD_TYPE = "client_public_access";

type ClientPublicAccessRequest = Request & {
  cookies?: Partial<Record<string, string>>;
};

interface ClientPublicAccessTokenPayload {
  type: typeof CLIENT_PUBLIC_ACCESS_PAYLOAD_TYPE;
  clientId: number;
  codeHash: string;
}

@Injectable()
export class ClientService {
  private readonly cookieDomain?: string;
  private readonly isProduction = process.env.NODE_ENV === "production";

  constructor(
    private readonly configService: ConfigService,
    private readonly jwtService: JwtService,
    private readonly prisma: PrismaService
  ) {
    this.cookieDomain = this.configService.get<string>("cookieDomain") ?? undefined;
  }

  async findAll(userId: number): Promise<ClientDto[]> {
    const clients = await this.prisma.client.findMany({
      where: { userId, archivedAt: null },
      include: clientWithOfferingsInclude,
      orderBy: { createdAt: "asc" }
    });

    return clients.map((client) => clientMapperExtend.toDTO(client));
  }

  async findArchived(userId: number): Promise<ClientDto[]> {
    const clients = await this.prisma.client.findMany({
      where: { userId, archivedAt: { not: null } },
      include: clientWithOfferingsInclude,
      orderBy: [{ archivedAt: "desc" }, { createdAt: "asc" }]
    });

    return clients.map((client) => clientMapperExtend.toDTO(client));
  }

  async findOne(userId: number, id: number): Promise<ClientDetailDto> {
    const client = await this.prisma.client.findFirst({
      where: { id, userId, archivedAt: null },
      include: clientWithOfferingDetailsInclude
    });

    if (!client) {
      throw new NotFoundException("Client not found");
    }

    return clientMapperExtend.toDetailDTO(client);
  }

  async findBalanceHistory(userId: number, id: number): Promise<ClientBalanceHistoryItemDto[]> {
    await assertClientOwnership(this.prisma, userId, id);

    return this.listBalanceHistory(id);
  }

  async findPublicBalanceHistory(
    token: string,
    request: ClientPublicAccessRequest
  ): Promise<ClientBalanceHistoryItemDto[]> {
    const client = await this.assertPublicAccess(token, request);

    return this.listBalanceHistory(client.id);
  }

  async findPublicAccess(
    token: string,
    request: ClientPublicAccessRequest
  ): Promise<PublicClientAccessDto> {
    const client = await this.findPublicClientRecord(token);

    return clientMapperExtend.toPublicAccessDTO(client, this.hasValidPublicAccess(request, client));
  }

  async verifyPublicAccessCode(
    token: string,
    dto: PublicClientAccessCodeDto,
    response: Response
  ): Promise<PublicClientDto> {
    const client = await this.findPublicClientRecord(token);

    if (!client) {
      throw new NotFoundException("Client not found");
    }

    if (this.normalizeAccessCode(dto.accessCode) !== client.publicAccessCode) {
      throw new UnauthorizedException("Invalid client access code");
    }

    this.setPublicAccessCookie(response, client, token);

    return clientMapperExtend.toPublicDTO(client);
  }

  async findPublicCheckout(token: string): Promise<PublicClientCheckoutDto> {
    const client = await this.findPublicClientRecord(token);

    if (!client) {
      throw new NotFoundException("Client not found");
    }

    return clientMapperExtend.toPublicCheckoutDTO(client);
  }

  private async listBalanceHistory(id: number): Promise<ClientBalanceHistoryItemDto[]> {
    const transactions = await this.prisma.balanceTransaction.findMany({
      where: {
        clientOffering: {
          clientId: id
        }
      },
      include: {
        clientOffering: {
          select: {
            id: true,
            offering: {
              select: {
                id: true,
                title: true,
                billingMode: true
              }
            }
          }
        },
        paymentTransaction: {
          select: {
            amount: true,
            currency: true
          }
        }
      },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }]
    });

    return transactions.map((transaction) =>
      balanceTransactionMapper.toClientHistoryItemDTO({
        id: transaction.id,
        clientOfferingId: transaction.clientOfferingId,
        offeringId: transaction.clientOffering.offering.id,
        offeringTitle: transaction.clientOffering.offering.title,
        offeringBillingMode: transaction.clientOffering.offering.billingMode as OfferingBillingMode,
        appointmentId: transaction.appointmentId,
        paymentTransactionId: transaction.paymentTransactionId,
        paymentAmount: transaction.paymentTransaction
          ? Number(transaction.paymentTransaction.amount)
          : null,
        paymentCurrency: transaction.paymentTransaction
          ? (transaction.paymentTransaction.currency as Currency)
          : null,
        reason: transaction.reason,
        unitsDelta: transaction.unitsDelta,
        createdAt: transaction.createdAt
      })
    );
  }

  async create(userId: number, dto: ClientCreateDto): Promise<ClientDto> {
    const parsedDto = clientCreateDtoSchema.parse(clientMapperExtend.toCreateDTO(dto));

    return this.prisma.$transaction(async (tx) => {
      const user = await tx.user.findUnique({
        where: { id: userId },
        select: { timeZone: true }
      });

      if (!user) {
        throw new NotFoundException("User not found");
      }

      const clientProfile = pickClientProfile(parsedDto);

      await assertOfferingsOwned(
        tx,
        userId,
        parsedDto.offerings.map((row) => row.offeringId)
      );

      await assertStaffOwned(
        tx,
        userId,
        parsedDto.offerings.flatMap((row) => (row.staffId != null ? [row.staffId] : []))
      );

      const client = await tx.client.create({
        data: {
          userId,
          publicToken: generatePublicToken(),
          publicAccessCode: generatePublicAccessCode(),
          ...clientProfile,
          timeZone: clientProfile.timeZone ?? user.timeZone
        }
      });

      await syncClientOfferings(tx, client.id, parsedDto.offerings);

      return clientMapperExtend.toDTO(await requireClient(tx, userId, client.id));
    });
  }

  async createFromPublicProfileOffering(
    publicSlug: string,
    offeringId: number,
    dto: PublicOfferingClientRequestDto
  ): Promise<PublicOfferingClientRequestResultDto> {
    return this.createFromPublicProfileRequest(publicSlug, offeringId, dto);
  }

  async createFromPublicProfile(
    publicSlug: string,
    dto: PublicOfferingClientRequestDto
  ): Promise<PublicOfferingClientRequestResultDto> {
    return this.createFromPublicProfileRequest(publicSlug, null, dto);
  }

  private async createFromPublicProfileRequest(
    publicSlug: string,
    offeringId: number | null,
    dto: PublicOfferingClientRequestDto
  ): Promise<PublicOfferingClientRequestResultDto> {
    const parsedDto = publicOfferingClientRequestDtoSchema.parse({
      ...dto,
      name: dto.name.trim(),
      email: dto.email?.trim().toLowerCase() || null,
      telegram: dto.telegram?.trim() || null,
      instagram: dto.instagram?.trim() || null,
      whatsapp: dto.whatsapp?.trim() || null,
      avatar: dto.avatar?.trim() || null,
      message: dto.message?.trim() || null
    });

    return this.prisma.$transaction(async (tx) => {
      const user = await tx.user.findUnique({
        where: {
          publicSlug: sanitizePublicSlug(publicSlug)
        },
        select: {
          id: true,
          language: true,
          timeZone: true,
          isPublicProfileEnabled: true
        }
      });

      if (!user || !user.isPublicProfileEnabled) {
        throw new NotFoundException("Profile not found");
      }

      const offering =
        offeringId === null
          ? null
          : await tx.offering.findFirst({
              where: {
                id: offeringId,
                userId: user.id,
                isActive: true,
                deletedAt: null
              },
              select: {
                id: true,
                title: true
              }
            });

      if (offeringId !== null && !offering) {
        throw new NotFoundException("Service not found");
      }

      const client = await tx.client.create({
        data: {
          userId: user.id,
          publicToken: generatePublicToken(),
          publicAccessCode: generatePublicAccessCode(),
          avatar: parsedDto.avatar,
          name: parsedDto.name,
          email: parsedDto.email,
          language: user.language,
          timeZone: user.timeZone,
          note: null,
          telegram: parsedDto.telegram,
          instagram: parsedDto.instagram,
          whatsapp: parsedDto.whatsapp
        }
      });

      if (offering) {
        await tx.clientOffering.create({
          data: {
            clientId: client.id,
            offeringId: offering.id,
            balance: 0,
            customCurrency: null,
            customPrice: null,
            customPackages: null,
            customSubscriptionPlans: Prisma.DbNull,
            customPaymentInstructions: null,
            isActive: true
          }
        });
      }

      await tx.notification.create({
        data: {
          userId: user.id,
          type: NotificationType.ClientJoinedFromPublicProfile,
          clientId: client.id,
          data: {
            offeringId: offering?.id ?? null,
            offeringTitle: offering?.title ?? null,
            contacts: {
              email: parsedDto.email,
              telegram: parsedDto.telegram,
              instagram: parsedDto.instagram,
              whatsapp: parsedDto.whatsapp
            },
            message: parsedDto.message
          }
        }
      });

      return { clientId: client.id };
    });
  }

  async update(userId: number, id: number, dto: ClientUpdateDto): Promise<ClientDto> {
    const existingClient = await this.prisma.client.findFirst({
      where: { id, userId, archivedAt: null },
      select: {
        id: true,
        email: true,
        clientIdentityId: true
      }
    });

    if (!existingClient) {
      throw new NotFoundException("Client not found");
    }

    const parsedDto = clientUpdateDtoSchema.parse(clientMapperExtend.toUpdateDTO(dto));

    if (
      existingClient.clientIdentityId !== null &&
      parsedDto.email !== undefined &&
      parsedDto.email !== existingClient.email
    ) {
      throw new ConflictException("Unlink Google account before changing client email");
    }

    return this.prisma.$transaction(async (tx) => {
      if (parsedDto.offerings !== undefined) {
        await assertOfferingsOwned(
          tx,
          userId,
          parsedDto.offerings.map((row) => row.offeringId)
        );

        await assertStaffOwned(
          tx,
          userId,
          parsedDto.offerings.flatMap((row) => (row.staffId != null ? [row.staffId] : []))
        );
      }

      await tx.client.update({
        where: { id },
        data: pickClientProfile(parsedDto)
      });

      if (parsedDto.offerings !== undefined) {
        await syncClientOfferings(tx, id, parsedDto.offerings);
      }

      return clientMapperExtend.toDTO(await requireClient(tx, userId, id));
    });
  }

  async archive(userId: number, id: number): Promise<ClientDto> {
    const existingClient = await this.prisma.client.findFirst({
      where: { id, userId, archivedAt: null },
      select: { id: true }
    });

    if (!existingClient) {
      throw new NotFoundException("Client not found");
    }

    const archivedClient = await this.prisma.client.update({
      where: { id },
      data: { archivedAt: new Date() },
      include: clientWithOfferingsInclude
    });

    return clientMapperExtend.toDTO(archivedClient);
  }

  async restore(userId: number, id: number): Promise<ClientDto> {
    const existingClient = await this.prisma.client.findFirst({
      where: { id, userId, archivedAt: { not: null } },
      select: { id: true }
    });

    if (!existingClient) {
      throw new NotFoundException("Client not found");
    }

    const restoredClient = await this.prisma.client.update({
      where: { id },
      data: { archivedAt: null },
      include: clientWithOfferingsInclude
    });

    return clientMapperExtend.toDTO(restoredClient);
  }

  async findPublicByToken(
    token: string,
    request: ClientPublicAccessRequest
  ): Promise<PublicClientDto> {
    const client = await this.assertPublicAccess(token, request);

    return clientMapperExtend.toPublicDTO(client);
  }

  async updatePublicByToken(
    token: string,
    dto: PublicClientUpdateDto,
    request: ClientPublicAccessRequest
  ): Promise<PublicClientDto> {
    const client = await this.assertPublicAccess(token, request);
    const parsedDto = publicClientUpdateDtoSchema.parse(clientMapper.toPublicUpdateDTO(dto));

    const updatedClient = await this.prisma.client.update({
      where: { id: client.id },
      data: {
        ...(parsedDto.language !== undefined ? { language: parsedDto.language } : {}),
        ...(parsedDto.timeZone !== undefined ? { timeZone: parsedDto.timeZone } : {})
      },
      include: clientPublicInclude
    });

    return clientMapperExtend.toPublicDTO(updatedClient);
  }

  async unlinkGoogleIdentity(userId: number, id: number): Promise<ClientDto> {
    await assertClientOwnership(this.prisma, userId, id);

    return this.prisma.$transaction(async (tx) => {
      await tx.client.update({
        where: { id },
        data: {
          clientIdentityId: null,
          email: null
        }
      });

      return clientMapperExtend.toDTO(await requireClient(tx, userId, id));
    });
  }

  async unlinkPublicGoogleIdentity(
    token: string,
    request: ClientPublicAccessRequest
  ): Promise<PublicClientDto> {
    const client = await this.assertPublicAccess(token, request);

    const updatedClient = await this.prisma.client.update({
      where: { id: client.id },
      data: {
        clientIdentityId: null,
        email: null
      },
      include: clientPublicInclude
    });

    return clientMapperExtend.toPublicDTO(updatedClient);
  }

  async remove(userId: number, id: number): Promise<void> {
    await assertClientOwnership(this.prisma, userId, id);

    await this.prisma.$transaction(async (tx) => {
      const clientOfferings = await tx.clientOffering.findMany({
        where: { clientId: id },
        select: { id: true }
      });
      const clientOfferingIds = clientOfferings.map((clientOffering) => clientOffering.id);

      if (clientOfferingIds.length > 0) {
        await tx.appointment.deleteMany({
          where: {
            userId,
            participants: {
              some: { clientOfferingId: { in: clientOfferingIds } },
              every: { clientOfferingId: { in: clientOfferingIds } }
            }
          }
        });
      }

      await tx.client.delete({ where: { id } });
    });
  }

  private async findPublicClientRecord(token: string) {
    const lookupTokens = [...new Set([resolvePublicTokenLookup(token), token])];

    return this.prisma.client.findFirst({
      where: {
        publicToken: {
          in: lookupTokens
        },
        archivedAt: null
      },
      include: clientPublicInclude
    });
  }

  async assertPublicAccess(
    token: string,
    request: ClientPublicAccessRequest
  ): Promise<ClientPublic> {
    const client = await this.findPublicClientRecord(token);

    if (!client) {
      throw new NotFoundException("Client not found");
    }

    if (!this.hasValidPublicAccess(request, client)) {
      throw new UnauthorizedException("Client access code is required");
    }

    return client;
  }

  private hasValidPublicAccess(
    request: ClientPublicAccessRequest,
    client: ClientPublic | null
  ): boolean {
    if (!client) {
      return false;
    }

    const authenticatedUserId = this.getAuthenticatedUserId(request);

    if (authenticatedUserId === client.userId) {
      return true;
    }

    const token = request.cookies?.[CLIENT_PUBLIC_ACCESS_COOKIE_NAME];

    if (!token) {
      return false;
    }

    try {
      const payload = this.jwtService.verify<ClientPublicAccessTokenPayload>(token);

      return (
        payload.type === CLIENT_PUBLIC_ACCESS_PAYLOAD_TYPE &&
        payload.clientId === client.id &&
        payload.codeHash === this.hashAccessCode(client.publicAccessCode)
      );
    } catch {
      return false;
    }
  }

  private getAuthenticatedUserId(request: ClientPublicAccessRequest): number | null {
    const header = request.get("authorization") ?? request.get("Authorization");

    if (!header?.startsWith("Bearer ")) {
      return null;
    }

    const token = header.slice("Bearer ".length).trim();

    if (!token) {
      return null;
    }

    try {
      const payload = this.jwtService.verify<{ sub: unknown; sid: unknown }>(token, {
        secret: this.configService.get<string>("jwtAccessSecret")
      });
      return accessTokenPayloadSchema.parse({
        sub: payload.sub,
        sid: payload.sid
      }).sub;
    } catch {
      return null;
    }
  }

  private setPublicAccessCookie(
    response: Response,
    client: ClientPublic,
    requestToken: string
  ): void {
    const cookieValue = this.jwtService.sign({
      type: CLIENT_PUBLIC_ACCESS_PAYLOAD_TYPE,
      clientId: client.id,
      codeHash: this.hashAccessCode(client.publicAccessCode)
    } satisfies ClientPublicAccessTokenPayload);
    const canonicalCookiePath = this.getPublicAccessCookiePath(
      toPublicTokenSlug(client.publicToken)
    );

    this.writePublicAccessCookie(response, cookieValue, canonicalCookiePath);

    const requestCookiePath = this.getPublicAccessCookiePath(requestToken);
    if (requestCookiePath !== canonicalCookiePath) {
      this.writePublicAccessCookie(response, cookieValue, requestCookiePath);
    }
  }

  private writePublicAccessCookie(response: Response, value: string, path: string): void {
    response.cookie(CLIENT_PUBLIC_ACCESS_COOKIE_NAME, value, {
      httpOnly: true,
      sameSite: "lax",
      secure: this.isProduction,
      path,
      maxAge: CLIENT_PUBLIC_ACCESS_COOKIE_MAX_AGE_MS,
      ...(this.cookieDomain ? { domain: this.cookieDomain } : {})
    });
  }

  private getPublicAccessCookiePath(token: string): string {
    return `/api/clients/public/${encodeURIComponent(token)}`;
  }

  private normalizeAccessCode(value: string): string {
    return value.trim().toUpperCase();
  }

  private hashAccessCode(value: string): string {
    return createHash("sha256").update(this.normalizeAccessCode(value)).digest("hex");
  }
}
