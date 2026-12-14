import { Prisma, Role } from "@prisma/client";
import { compare, hash } from "bcryptjs";

import { prisma } from "../../lib/db.js";
import { ApiError } from "../../lib/http.js";
import type { LoginInput, RegisterInput, UpdateMeInput } from "./schema.js";
import type { AuthUser } from "./types.js";

const publicUserSelect = {
  id: true,
  name: true,
  email: true,
  role: true,
} satisfies Prisma.UserSelect;

export async function registerUser(
  input: RegisterInput,
): Promise<AuthUser> {
  const email = input.email.toLowerCase();
  const existing = await prisma.user.findUnique({
    where: { email },
    select: { id: true },
  });

  if (existing) {
    throw new ApiError(409, "An account with this email already exists");
  }

  const passwordHash = await hash(input.password, 10);

  try {
    return await prisma.user.create({
      data: {
        name: input.name,
        email,
        passwordHash,
        role: Role.USER,
      },
      select: publicUserSelect,
    });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      throw new ApiError(409, "An account with this email already exists");
    }

    throw error;
  }
}

export async function authenticateUser(
  input: LoginInput,
): Promise<AuthUser> {
  const user = await prisma.user.findUnique({
    where: { email: input.email.toLowerCase() },
    select: {
      ...publicUserSelect,
      passwordHash: true,
      isActive: true,
    },
  });

  if (!user) {
    throw new ApiError(401, "Invalid email or password");
  }

  const passwordMatches = await compare(input.password, user.passwordHash);

  if (!passwordMatches) {
    throw new ApiError(401, "Invalid email or password");
  }

  if (!user.isActive) {
    throw new ApiError(403, "This account has been deactivated");
  }

  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
  };
}

export async function getUser(userId: number): Promise<AuthUser> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: publicUserSelect,
  });

  if (!user) {
    throw new ApiError(401, "Your session is no longer valid");
  }

  return user;
}

export async function updateUser(
  userId: number,
  input: UpdateMeInput,
): Promise<AuthUser> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, passwordHash: true },
  });

  if (!user) {
    throw new ApiError(401, "Your session is no longer valid");
  }

  const data: Prisma.UserUpdateInput = {};

  if (input.name !== undefined) {
    data.name = input.name;
  }

  if (input.newPassword !== undefined) {
    const passwordMatches = await compare(
      input.currentPassword ?? "",
      user.passwordHash,
    );

    if (!passwordMatches) {
      throw new ApiError(400, "Current password is incorrect");
    }

    data.passwordHash = await hash(input.newPassword, 10);
  }

  return prisma.user.update({
    where: { id: userId },
    data,
    select: publicUserSelect,
  });
}
