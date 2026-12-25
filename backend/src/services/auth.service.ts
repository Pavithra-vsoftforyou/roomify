import { prisma } from "../config/database.js";
import { Prisma } from "../generated/prisma/client.js";
import type { UserRole } from "../generated/prisma/enums.js";
import { ApiError } from "../utils/api-error.js";
import { signSessionToken, type SessionClaims } from "../utils/jwt.js";
import { hashPassword, verifyPassword } from "../utils/password.js";

const SESSION_TTL_SECONDS = 7 * 24 * 60 * 60;

export interface PublicUser {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: UserRole;
}

export interface RegisterInput {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
}

function toPublicUser(user: { id: string; email: string; firstName: string; lastName: string; role: UserRole }): PublicUser {
  return { id: user.id, email: user.email, firstName: user.firstName, lastName: user.lastName, role: user.role };
}

/** Creates a login and the matching guest profile. Refuses an email that already has a login. */
export async function register(input: RegisterInput): Promise<PublicUser> {
  const email = input.email.trim().toLowerCase();
  if (await prisma.user.findUnique({ where: { email }, select: { id: true } })) {
    throw new ApiError(409, "EMAIL_TAKEN", "An account with this email already exists");
  }

  try {
    const user = await prisma.$transaction(async (tx) => {
      const created = await tx.user.create({
        data: { email, passwordHash: hashPassword(input.password), firstName: input.firstName, lastName: input.lastName, role: "CUSTOMER" },
      });
      // A guest who booked by phone before registering keeps their history.
      const existingCustomer = await tx.customer.findUnique({ where: { email }, select: { id: true, userId: true } });
      if (existingCustomer && existingCustomer.userId === null) {
        await tx.customer.update({ where: { id: existingCustomer.id }, data: { userId: created.id } });
      } else if (!existingCustomer) {
        await tx.customer.create({ data: { userId: created.id, email, firstName: input.firstName, lastName: input.lastName } });
      }
      await tx.auditLog.create({
        data: { userId: created.id, action: "CREATE", entityType: "users", entityId: created.id, after: { email, role: created.role } },
      });
      return created;
    });
    return toPublicUser(user);
  } catch (error) {
    // Two registrations raced for the same email; the unique index caught the second.
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      throw new ApiError(409, "EMAIL_TAKEN", "An account with this email already exists");
    }
    throw error;
  }
}

/** Checks the password against the stored hash. The error is the same whether the email or the password is wrong. */
export async function login(email: string, password: string): Promise<{ token: string; user: PublicUser }> {
  const user = await prisma.user.findUnique({ where: { email: email.trim().toLowerCase() } });
  const valid = user !== null && user.isActive && verifyPassword(password, user.passwordHash);
  if (!user || !valid) {
    throw new ApiError(401, "INVALID_CREDENTIALS", "Email or password is incorrect");
  }

  await prisma.$transaction([
    prisma.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } }),
    prisma.auditLog.create({ data: { userId: user.id, action: "LOGIN", entityType: "users", entityId: user.id } }),
  ]);

  const claims: SessionClaims = { sub: user.id, email: user.email, name: `${user.firstName} ${user.lastName}`, role: user.role };
  return { token: signSessionToken(claims, SESSION_TTL_SECONDS), user: toPublicUser(user) };
}

export async function currentUser(userId: string): Promise<PublicUser> {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user || !user.isActive) throw new ApiError(401, "UNAUTHENTICATED", "Sign in to continue");
  return toPublicUser(user);
}

export async function recordLogout(userId: string): Promise<void> {
  await prisma.auditLog.create({ data: { userId, action: "LOGOUT", entityType: "users", entityId: userId } });
}
