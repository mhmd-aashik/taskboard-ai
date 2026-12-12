import {
  Injectable,
  Inject,
  ConflictException,
  UnauthorizedException,
} from '@nestjs/common';
import { and, eq, isNull } from 'drizzle-orm';
import { NodePgDatabase } from 'drizzle-orm/node-postgres';

import { DATABASE } from '../database/database.module.js';
import * as schema from '../database/schema/index.js';
import { RegisterDto } from './dto/register.dto.js';
import { LoginDto } from './dto/login.dto.js';
import { hashPassword, verifyPassword } from './utils/password.js';
import { JwtService } from '@nestjs/jwt';
import { JwtPayload } from './interfaces/jwt-payload.interface.js';
import { ConfigService } from '@nestjs/config';
import { randomUUID } from 'crypto';
import { generateRefreshToken, hashToken } from './utils/token.js';
import { RefreshDto } from './dto/refresh.dto.js';

@Injectable()
export class AuthService {
  constructor(
    @Inject(DATABASE)
    private readonly db: NodePgDatabase<typeof schema>,
    private readonly jwtService: JwtService,
    private readonly config: ConfigService,
  ) {}

  async register(dto: RegisterDto) {
    const email = dto.email.trim().toLowerCase();

    const passwordHash = await hashPassword(dto.password);

    const [user] = await this.db
      .insert(schema.users)
      .values({
        name: dto.name,
        email,
        passwordHash,
      })
      .onConflictDoNothing({
        target: schema.users.email,
      })
      .returning({
        id: schema.users.id,
        name: schema.users.name,
        email: schema.users.email,
        createdAt: schema.users.createdAt,
      });

    if (!user) {
      throw new ConflictException('Email already registered');
    }

    return user;
  }

  async login(dto: LoginDto) {
    const email = dto.email.trim().toLowerCase();

    const [user] = await this.db
      .select()
      .from(schema.users)
      .where(eq(schema.users.email, email))
      .limit(1);

    if (!user) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const valid = await verifyPassword(user.passwordHash, dto.password);

    if (!valid) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const accessToken = await this.generateAccessToken(user);

    const refreshToken = await this.createRefreshSession(user.id);

    return {
      accessToken,
      refreshToken,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
      },
    };
  }

  async refresh(dto: RefreshDto) {
    const tokenHash = hashToken(dto.refreshToken);

    const result = await this.db.transaction(async (tx) => {
      const [session] = await tx
        .select()
        .from(schema.refreshTokens)
        .where(eq(schema.refreshTokens.tokenHash, tokenHash))
        .for('update');

      if (!session) {
        return null;
      }

      // Reuse detection
      if (session.revokedAt) {
        await tx
          .update(schema.refreshTokens)
          .set({ revokedAt: new Date() })
          .where(
            and(
              eq(schema.refreshTokens.familyId, session.familyId),
              isNull(schema.refreshTokens.revokedAt),
            ),
          );

        return null;
      }

      if (session.expiresAt <= new Date()) {
        return null;
      }

      const [user] = await tx
        .select()
        .from(schema.users)
        .where(eq(schema.users.id, session.userId));

      if (!user) {
        return null;
      }

      // Revoke the current refresh token
      await tx
        .update(schema.refreshTokens)
        .set({ revokedAt: new Date() })
        .where(eq(schema.refreshTokens.id, session.id));

      const newRefreshToken = generateRefreshToken();

      // Create replacement in the same family
      await tx.insert(schema.refreshTokens).values({
        userId: session.userId,
        familyId: session.familyId,
        tokenHash: hashToken(newRefreshToken),
        expiresAt: session.expiresAt,
      });

      const accessToken = await this.generateAccessToken(user);

      return {
        accessToken,
        refreshToken: newRefreshToken,
      };
    });

    if (!result) {
      throw new UnauthorizedException('Invalid refresh token');
    }

    return result;
  }

  async logout(dto: RefreshDto) {
    const tokenHash = hashToken(dto.refreshToken);

    await this.db.transaction(async (tx) => {
      const [session] = await tx
        .select()
        .from(schema.refreshTokens)
        .where(eq(schema.refreshTokens.tokenHash, tokenHash))
        .for('update');

      if (!session) return;

      await tx
        .update(schema.refreshTokens)
        .set({ revokedAt: new Date() })
        .where(
          and(
            eq(schema.refreshTokens.familyId, session.familyId),
            isNull(schema.refreshTokens.revokedAt),
          ),
        );
    });

    return { message: 'Logged out successfully' };
  }

  private async generateAccessToken(user: {
    id: string;
    email: string;
  }): Promise<string> {
    const payload: JwtPayload = {
      sub: user.id,
      email: user.email,
    };

    return this.jwtService.signAsync(payload);
  }

  private async createRefreshSession(userId: string) {
    const refreshToken = generateRefreshToken();

    const ttl = Number(this.config.getOrThrow('REFRESH_TOKEN_TTL'));

    await this.db.insert(schema.refreshTokens).values({
      userId,
      familyId: randomUUID(),
      tokenHash: hashToken(refreshToken),
      expiresAt: new Date(Date.now() + ttl * 1000),
    });

    return refreshToken;
  }
}
