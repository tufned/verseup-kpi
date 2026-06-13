import { InternalServerErrorException } from "@nestjs/common";
import type { PrismaService } from "../../../prisma/prisma.service";

export function buildDisplayName(name: string | null, email: string): string {
  const normalizedName = name?.trim();

  if (normalizedName) {
    return normalizedName;
  }

  const [localPart = "User"] = email.split("@");

  return localPart || "User";
}

export async function generateUniquePublicSlug(
  prisma: PrismaService,
  baseValue: string
): Promise<string> {
  const baseSlug = slugify(baseValue);

  for (let suffix = 0; suffix < 1000; suffix += 1) {
    const candidate = suffix === 0 ? baseSlug : `${baseSlug}-${suffix + 1}`;
    const existingUser = await prisma.user.findUnique({
      where: {
        publicSlug: candidate
      },
      select: {
        id: true
      }
    });

    if (!existingUser) {
      return candidate;
    }
  }

  throw new InternalServerErrorException("Unable to generate a unique public slug");
}

function slugify(value: string): string {
  const normalized = value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

  return normalized || "user";
}

export function sanitizePublicSlug(value: string): string {
  return slugify(value);
}
