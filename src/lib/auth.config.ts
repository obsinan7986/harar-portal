import type { NextAuthConfig } from "next-auth";

// Edge-safe Auth.js config shared by proxy.ts and src/lib/auth.ts.
export const ADMIN_SESSION_MAX_AGE_SECONDS = 15 * 60; // 15 minutes of inactivity
export const ADMIN_SESSION_UPDATE_AGE_SECONDS = 3 * 60; // refresh cookie on activity every 3 minutes

export const authConfig: NextAuthConfig = {
  session: {
    strategy: "jwt",
    maxAge: ADMIN_SESSION_MAX_AGE_SECONDS,
    updateAge: ADMIN_SESSION_UPDATE_AGE_SECONDS,
  },
  pages: {
    signIn: "/admin/login",
  },
  providers: [],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.role = user.role ?? "ADMIN";
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = typeof token.id === "string" ? token.id : "";
        session.user.role = typeof token.role === "string" ? token.role : "";
      }
      return session;
    },
  },
};
