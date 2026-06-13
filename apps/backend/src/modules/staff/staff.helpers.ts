import { NotFoundException } from "@nestjs/common";
import type { Staff } from "generated/prisma/client";
import type { PrismaService } from "../../prisma/prisma.service";

export async function assertStaffOwnership(
  prisma: PrismaService,
  userId: number,
  staffId: number
): Promise<Staff> {
  const staff = await prisma.staff.findFirst({ where: { id: staffId, userId } });

  if (!staff) {
    throw new NotFoundException("Staff not found");
  }

  return staff;
}
