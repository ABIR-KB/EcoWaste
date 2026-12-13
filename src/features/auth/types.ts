import type { Role } from "@prisma/client";

export type AuthUser = {
  id: number;
  name: string;
  email: string;
  role: Role;
};

export type AuthResponse = {
  user: AuthUser;
};
