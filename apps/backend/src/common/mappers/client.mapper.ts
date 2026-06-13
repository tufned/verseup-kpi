import {
  clientOfferingMapper,
  clientLinksSchema,
  clientMapper,
  LANGUAGE,
  Currency,
  OfferingBillingMode,
  OfferingType,
  subscriptionPlansSchema,
  type ClientDetailDto,
  type ClientDto,
  type PublicClientAccessDto,
  type PublicClientCheckoutDto,
  type PublicClientDto,
  type SubscriptionPlanDto
} from "@verseup/core";
import { Prisma } from "generated/prisma/client";
import { parseSubscriptionPlans } from "./offering.mapper";
import { toPublicTokenSlug } from "../utils/generate-public-token";

export function parseClientLinks(value: unknown): string[] {
  const parsed = clientLinksSchema.safeParse(value);
  return parsed.success ? parsed.data : [];
}

function parseCustomSubscriptionPlans(value: unknown): SubscriptionPlanDto[] | null {
  if (value === null) {
    return null;
  }

  const parsed = subscriptionPlansSchema.safeParse(value);
  return parsed.success ? parsed.data : [];
}

export const clientOfferingDetailsInclude = {
  offering: true,
  staff: {
    select: {
      id: true,
      name: true,
      avatar: true
    }
  }
} satisfies Prisma.ClientOfferingInclude;

export type ClientOfferingWithDetails = Prisma.ClientOfferingGetPayload<{
  include: typeof clientOfferingDetailsInclude;
}>;

export function toClientOfferingDetailsDTO(clientOffering: ClientOfferingWithDetails) {
  return clientOfferingMapper.toDetailsDTO({
    id: clientOffering.id,
    clientId: clientOffering.clientId,
    staffId: clientOffering.staffId,
    customCurrency: clientOffering.customCurrency as Currency | null,
    customPrice: clientOffering.customPrice === null ? null : Number(clientOffering.customPrice),
    customPackages: clientOffering.customPackages,
    customSubscriptionPlans: parseCustomSubscriptionPlans(clientOffering.customSubscriptionPlans),
    customPaymentInstructions: clientOffering.customPaymentInstructions,
    offeringId: clientOffering.offeringId,
    balance: clientOffering.balance,
    isActive: clientOffering.isActive,
    subscriptionLastDebitedAt: clientOffering.subscriptionLastDebitedAt,
    createdAt: clientOffering.createdAt,
    updatedAt: clientOffering.updatedAt,
    staff: clientOffering.staff,
    offering: {
      id: clientOffering.offering.id,
      title: clientOffering.offering.title,
      description: clientOffering.offering.description,
      price: clientOffering.offering.price,
      duration: clientOffering.offering.duration,
      type: clientOffering.offering.type as OfferingType,
      billingMode: clientOffering.offering.billingMode as OfferingBillingMode,
      currency: clientOffering.offering.currency as Currency,
      packages: clientOffering.offering.packages,
      subscriptionPlans: parseSubscriptionPlans(clientOffering.offering.subscriptionPlans)
    }
  });
}

export const clientWithOfferingsInclude = {
  clientOfferings: {
    where: { isActive: true },
    orderBy: { offeringId: "asc" }
  }
} satisfies Prisma.ClientInclude;

export type ClientWithOfferings = Prisma.ClientGetPayload<{
  include: typeof clientWithOfferingsInclude;
}>;

export const clientWithOfferingDetailsInclude = {
  clientOfferings: {
    where: { isActive: true },
    orderBy: { offeringId: "asc" },
    include: clientOfferingDetailsInclude
  }
} satisfies Prisma.ClientInclude;

export type ClientWithOfferingDetails = Prisma.ClientGetPayload<{
  include: typeof clientWithOfferingDetailsInclude;
}>;

export const clientPublicInclude = {
  clientIdentity: {
    select: {
      email: true,
      displayName: true
    }
  },
  user: {
    select: {
      displayName: true,
      avatarUrl: true,
      publicSlug: true,
      cancellationPolicyHours: true,
      timeZone: true,
      bio: true
    }
  },
  clientOfferings: {
    where: { isActive: true },
    orderBy: { offeringId: "asc" },
    include: clientOfferingDetailsInclude
  },
  groupMemberships: {
    include: {
      group: {
        select: {
          id: true,
          title: true,
          offeringId: true,
          staff: {
            select: {
              id: true,
              name: true,
              avatar: true
            }
          },
          links: true,
          members: {
            select: {
              clientId: true
            }
          }
        }
      }
    },
    orderBy: { createdAt: "asc" }
  }
} satisfies Prisma.ClientInclude;

export type ClientPublic = Prisma.ClientGetPayload<{
  include: typeof clientPublicInclude;
}>;

const clientMapperExtend = {
  ...clientMapper,

  toDTO(client: ClientWithOfferings): ClientDto {
    const dto = clientMapper.toDTO({
      ...client,
      isGoogleLinked: client.clientIdentityId !== null,
      language: client.language as LANGUAGE,
      timeZone: client.timeZone,
      links: parseClientLinks(client.links),
      offerings: client.clientOfferings.map((row) => row.offeringId)
    });

    return {
      ...dto,
      publicToken: toPublicTokenSlug(dto.publicToken)
    };
  },

  toDetailDTO(client: ClientWithOfferingDetails): ClientDetailDto {
    const dto = clientMapper.toDTO({
      ...client,
      isGoogleLinked: client.clientIdentityId !== null,
      language: client.language as LANGUAGE,
      timeZone: client.timeZone,
      links: parseClientLinks(client.links),
      offerings: client.clientOfferings.map((row) => row.offeringId)
    });

    return {
      ...dto,
      publicToken: toPublicTokenSlug(dto.publicToken),
      clientOfferings: client.clientOfferings.map((row) => toClientOfferingDetailsDTO(row))
    };
  },

  toPublicDTO(client: ClientPublic): PublicClientDto {
    return {
      id: client.id,
      publicToken: toPublicTokenSlug(client.publicToken),
      isGoogleLinked: client.clientIdentityId !== null,
      googleIdentity: client.clientIdentity
        ? {
            email: client.clientIdentity.email,
            displayName: client.clientIdentity.displayName
          }
        : null,
      name: client.name,
      email: client.email,
      language: client.language as LANGUAGE,
      timeZone: client.timeZone,
      publicNote: client.publicNote,
      links: parseClientLinks(client.links),
      tutor: {
        displayName: client.user.displayName,
        avatarUrl: client.user.avatarUrl,
        publicSlug: client.user.publicSlug,
        cancellationPolicyHours: client.user.cancellationPolicyHours,
        timeZone: client.user.timeZone,
        bio: client.user.bio
      },
      groups: client.groupMemberships.map((membership) => ({
        id: membership.group.id,
        title: membership.group.title,
        offeringId: membership.group.offeringId,
        staff: membership.group.staff,
        links: parseClientLinks(membership.group.links),
        members: membership.group.members.map((member) => ({
          id: member.clientId
        }))
      })),
      clientOfferings: client.clientOfferings.map((row) => toClientOfferingDetailsDTO(row))
    };
  },

  toPublicAccessDTO(client: ClientPublic | null, isAccessGranted = false): PublicClientAccessDto {
    if (!client) {
      return {
        exists: false,
        isLinked: false,
        isAccessGranted: false,
        client: null
      };
    }

    return {
      exists: true,
      isLinked: client.clientIdentityId !== null,
      isAccessGranted,
      client: {
        name: client.name,
        email: client.email,
        publicToken: toPublicTokenSlug(client.publicToken),
        language: client.language as LANGUAGE,
        timeZone: client.timeZone,
        tutor: {
          displayName: client.user.displayName,
          avatarUrl: client.user.avatarUrl,
          publicSlug: client.user.publicSlug
        }
      }
    };
  },

  toPublicCheckoutDTO(client: ClientPublic): PublicClientCheckoutDto {
    return {
      id: client.id,
      publicToken: toPublicTokenSlug(client.publicToken),
      language: client.language as LANGUAGE,
      timeZone: client.timeZone,
      clientOfferings: client.clientOfferings.map((row) => toClientOfferingDetailsDTO(row))
    };
  }
};

export default clientMapperExtend;
