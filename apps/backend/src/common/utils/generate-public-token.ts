import { randomInt } from "node:crypto";
import {
  parse as uuidParse,
  stringify as uuidStringify,
  v4 as uuidv4,
  validate as uuidValidate
} from "uuid";

const PUBLIC_ACCESS_CODE_ALPHABET = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
const PUBLIC_ACCESS_CODE_LENGTH = 8;

function isUuidToken(value: string): boolean {
  return uuidValidate(value);
}

export function generatePublicToken(): string {
  return uuidv4();
}

export function generatePublicAccessCode(): string {
  let code = "";

  for (let index = 0; index < PUBLIC_ACCESS_CODE_LENGTH; index += 1) {
    code += PUBLIC_ACCESS_CODE_ALPHABET[randomInt(PUBLIC_ACCESS_CODE_ALPHABET.length)];
  }

  return code;
}

export function toPublicTokenSlug(value: string): string {
  if (!isUuidToken(value)) {
    return value;
  }

  return Buffer.from(uuidParse(value)).toString("base64url");
}

export function resolvePublicTokenLookup(value: string): string {
  if (isUuidToken(value)) {
    return value.toLowerCase();
  }

  try {
    const bytes = Buffer.from(value, "base64url");

    if (bytes.length !== 16) {
      return value;
    }

    return uuidStringify(bytes).toLowerCase();
  } catch {
    return value;
  }
}
