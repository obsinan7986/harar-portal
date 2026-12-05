import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import { z } from "zod";
import { authConfig } from "@/lib/auth.config";
import { prisma } from "@/lib/db";
import {
  clearFailedLogins,
  isLoginRateLimited,
  recordFailedLogin,
} from "@/lib/rate-limit";

const credentialsSchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(1),
});

function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    return forwarded.split(",")[0]?.trim() || "unknown";
  }
  return request.headers.get("x-real-ip")?.trim() || "unknown";
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  providers: [
    Credentials({
      name: "Admin credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials, request) {
        const parsed = credentialsSchema.safeParse(credentials);
        if (!parsed.success) {
          return null;
        }

        const email = parsed.data.email.toLowerCase();
        const ip = getClientIp(request);

        if (isLoginRateLimited(email, ip)) {
          return null;
        }

        const admin = await prisma.admin.findUnique({
          where: { email },
          select: {
            id: true,
            email: true,
            passwordHash: true,
            role: true,
          },
        });

        if (!admin) {
          recordFailedLogin(email, ip);
          return null;
        }

        const passwordMatches = await bcrypt.compare(
          parsed.data.password,
          admin.passwordHash,
        );

        if (!passwordMatches) {
          recordFailedLogin(email, ip);
          return null;
        }

        clearFailedLogins(email, ip);

        return {
          id: String(admin.id),
          email: admin.email,
          role: admin.role,
        };
      },
    }),
  ],
});

export type VerifiedAdmin = {
  id: number;
  email: string;
  role: string;
};

/**
 * Verifies the current admin session against the database on the server.
 * Redirects to /admin/login if missing or invalid.
 */
export async function requireAdmin(): Promise<VerifiedAdmin> {
  const session = await auth();
  const email = session?.user?.email;

  if (!email || session.user.role !== "ADMIN") {
    redirect("/admin/login");
  }

  const admin = await prisma.admin.findUnique({
    where: { email },
    select: {
      id: true,
      email: true,
      role: true,
    },
  });

  if (!admin || admin.role !== "ADMIN") {
    redirect("/admin/login");
  }

  return admin;
}
