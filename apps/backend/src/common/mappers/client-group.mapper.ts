import { clientGroupMapper, type ClientGroupWithMembersDto } from "@verseup/core";
import { Prisma } from "generated/prisma/client";
import clientMapperExtend, { clientWithOfferingsInclude, parseClientLinks } from "./client.mapper";

export const clientGroupWithMembersInclude = {
  staff: {
    select: {
      id: true,
      name: true,
      avatar: true
    }
  },
  members: {
    where: {
      client: { archivedAt: null }
    },
    include: {
      client: { include: clientWithOfferingsInclude }
    },
    orderBy: { createdAt: "asc" }
  }
} satisfies Prisma.ClientGroupInclude;

export type ClientGroupWithMembers = Prisma.ClientGroupGetPayload<{
  include: typeof clientGroupWithMembersInclude;
}>;

const clientGroupMapperExtend = {
  ...clientGroupMapper,

  toWithMembersDTO(group: ClientGroupWithMembers): ClientGroupWithMembersDto {
    return clientGroupMapper.toWithMembersDTO({
      ...group,
      links: parseClientLinks(group.links),
      members: group.members.map((membership) => clientMapperExtend.toDTO(membership.client))
    });
  }
};

export default clientGroupMapperExtend;
