import { Elysia } from "elysia";
import { betterAuth } from "better-auth";
import { prismaAdapter } from "@better-auth/prisma-adapter";
import { prisma } from "@/lib/prisma";
import { bearer, openAPI } from "better-auth/plugins";
import { ERROR_CODES } from "@/lib/http/error-codes";

const APP_URL = process.env.BETTER_AUTH_URL || "http://localhost:3000";

const auth = betterAuth({
  database: prismaAdapter(prisma, {
    provider: "postgresql",
  }),
  baseURL: APP_URL,
  basePath: "/auth",
  trustedOrigins: [APP_URL],
  secret: process.env.BETTER_AUTH_SECRET,
  emailAndPassword: {
    enabled: true,
  },
  plugins: [openAPI(), bearer()],
  databaseHooks: {
    user: {
      create: {
        after: async (user) => {
          await prisma.$transaction(async (tx) => {
            const profile = await tx.profile.upsert({
              where: {
                userId: user.id,
              },
              create: {
                userId: user.id,
                displayName: user.name,
                avatarUrl: user.image,
              },
              update: {},
            });

            await tx.userProgress.upsert({
              where: {
                profileId: profile.id,
              },
              create: {
                profileId: profile.id,
                xp: 0,
              },
              update: {},
            });
          });
        },
      },
    },
  },
});

export const authPlugin = new Elysia({ name: "auth" }).mount(auth.handler).macro({
  requiredAuth: {
    async resolve({ status, request: { headers } }) {
      const session = await auth.api.getSession({
        headers,
      });

      if (!session)
        return status(401, {
          code: ERROR_CODES.AUTH_UNAUTHORIZED,
          message: "Authorization is required for this endpoint.",
        });

      return {
        user: session.user,
        session: session.session,
      };
    },
  },
});

let _schema: ReturnType<typeof auth.api.generateOpenAPISchema>;
const getSchema = async () => (_schema ??= auth.api.generateOpenAPISchema());
export const AuthOpenAPI = {
  getPaths: (prefix = "/auth") =>
    getSchema().then(({ paths }) => {
      const reference: typeof paths = Object.create(null);
      for (const path of Object.keys(paths)) {
        const key = prefix + path;
        reference[key] = paths[path];
        for (const method of Object.keys(paths[path])) {
          const operation = (reference[key] as any)[method];
          operation.tags = ["Better Auth"];
        }
      }
      return reference;
    }) as Promise<any>,
  components: getSchema().then(({ components }) => components) as Promise<any>,
} as const;
