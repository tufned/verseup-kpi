import {
  authMeDtoSchema,
  authRefreshDtoSchema,
  type AuthMeDto,
  type AuthRefreshDto,
  type AuthSessionDto
} from "../validation/auth.schema.js";
import userMapper from "./user.mapper.js";

type AuthMeSource = {
  user: Parameters<typeof userMapper.toDTO>[0];
  session: AuthSessionDto;
};

const authMapper = {
  toMeDTO(data: AuthMeSource): AuthMeDto {
    return authMeDtoSchema.parse({
      user: userMapper.toDTO(data.user),
      session: {
        id: data.session.id,
        createdAt: data.session.createdAt,
        expiresAt: data.session.expiresAt,
        lastUsedAt: data.session.lastUsedAt,
        ip: data.session.ip,
        userAgent: data.session.userAgent
      }
    });
  },

  toRefreshDTO(data: AuthRefreshDto): AuthRefreshDto {
    return authRefreshDtoSchema.parse({
      accessToken: data.accessToken,
      tokenType: data.tokenType,
      expiresIn: data.expiresIn
    });
  }
};

export default authMapper;
