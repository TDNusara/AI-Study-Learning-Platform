import { prisma } from '../config/prisma';
import { hashPassword, comparePassword } from '../utils/password';
import {
  generateAccessToken,
  generateRefreshToken,
  hashToken,
  verifyRefreshToken,
} from '../utils/jwt';
import { RegisterInput, LoginInput } from '../validators/authValidators';
import { AppError } from '../middleware/errorHandler';

export class AuthService {
  static async register(data: RegisterInput) {
    const existingUser = await prisma.user.findUnique({
      where: { email: data.email },
    });

    if (existingUser) {
      const error: AppError = new Error('An account with this email address already exists');
      error.statusCode = 409;
      throw error;
    }

    const passwordHash = await hashPassword(data.password);

    const user = await prisma.user.create({
      data: {
        email: data.email,
        passwordHash,
        firstName: data.firstName,
        lastName: data.lastName,
      },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        role: true,
        avatarUrl: true,
        createdAt: true,
      },
    });

    const jwtPayload = { userId: user.id, email: user.email, role: user.role };
    const accessToken = generateAccessToken(jwtPayload);
    const { token: refreshToken, tokenHash, expiresAt } = generateRefreshToken(jwtPayload);

    await prisma.refreshToken.create({
      data: {
        tokenHash,
        userId: user.id,
        expiresAt,
      },
    });

    return { user, accessToken, refreshToken };
  }

  static async login(data: LoginInput) {
    const user = await prisma.user.findUnique({
      where: { email: data.email },
    });

    if (!user) {
      const error: AppError = new Error('Invalid email or password');
      error.statusCode = 401;
      throw error;
    }

    const isPasswordValid = await comparePassword(data.password, user.passwordHash);
    if (!isPasswordValid) {
      const error: AppError = new Error('Invalid email or password');
      error.statusCode = 401;
      throw error;
    }

    const jwtPayload = { userId: user.id, email: user.email, role: user.role };
    const accessToken = generateAccessToken(jwtPayload);
    const { token: refreshToken, tokenHash, expiresAt } = generateRefreshToken(jwtPayload);

    // Persist refresh token hash
    await prisma.refreshToken.create({
      data: {
        tokenHash,
        userId: user.id,
        expiresAt,
      },
    });

    const safeUser = {
      id: user.id,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      role: user.role,
      avatarUrl: user.avatarUrl,
      createdAt: user.createdAt,
    };

    return { user: safeUser, accessToken, refreshToken };
  }

  static async refresh(token: string) {
    let decoded;
    try {
      decoded = verifyRefreshToken(token);
    } catch {
      const error: AppError = new Error('Invalid or expired refresh token');
      error.statusCode = 401;
      throw error;
    }

    const tokenHash = hashToken(token);
    const storedToken = await prisma.refreshToken.findUnique({
      where: { tokenHash },
      include: { user: true },
    });

    if (!storedToken || storedToken.expiresAt < new Date()) {
      // If expired or not found, cleanup
      if (storedToken) {
        await prisma.refreshToken.delete({ where: { id: storedToken.id } });
      }
      const error: AppError = new Error('Refresh token revoked or expired');
      error.statusCode = 401;
      throw error;
    }

    // Rotate refresh token: delete old, issue new pair
    await prisma.refreshToken.delete({ where: { id: storedToken.id } });

    const jwtPayload = {
      userId: storedToken.user.id,
      email: storedToken.user.email,
      role: storedToken.user.role,
    };

    const newAccessToken = generateAccessToken(jwtPayload);
    const { token: newRefreshToken, tokenHash: newTokenHash, expiresAt } = generateRefreshToken(jwtPayload);

    await prisma.refreshToken.create({
      data: {
        tokenHash: newTokenHash,
        userId: storedToken.user.id,
        expiresAt,
      },
    });

    return {
      accessToken: newAccessToken,
      refreshToken: newRefreshToken,
    };
  }

  static async logout(token: string) {
    const tokenHash = hashToken(token);
    await prisma.refreshToken.deleteMany({
      where: { tokenHash },
    });
  }

  static async getMe(userId: string) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        role: true,
        avatarUrl: true,
        createdAt: true,
        _count: {
          select: {
            subjects: true,
            documents: true,
            quizzes: true,
            flashcardSets: true,
          },
        },
      },
    });

    if (!user) {
      const error: AppError = new Error('User not found');
      error.statusCode = 404;
      throw error;
    }

    return user;
  }
}
