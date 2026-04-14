import { ERROR_CODES } from "@/lib/http";
import { prisma } from "@/lib/prisma";
import { status } from "elysia";
import { ProfileModel } from "./model";

export abstract class ProfileService {
  static async getProfile(userId: string) {
    const profile = await prisma.profile.findUnique({
      where: { userId },
      include: {
        progress: true,
      },
    });

    if (!profile) {
      throw status(404, {
        code: ERROR_CODES.PROFILE_NOT_FOUND,
        message: "Profile was not found for the current user.",
      });
    }

    return profile;
  }

  static async updateProfile(userId: string, body: ProfileModel["profileUpdate"]) {
    if (Object.keys(body).length === 0) {
      throw status(400, {
        code: ERROR_CODES.PROFILE_UPDATE_EMPTY,
        message: "At least one profile field must be provided.",
      });
    }

    return prisma.$transaction(async (tx) => {
      const profile = await tx.profile.upsert({
        where: { userId },
        create: {
          userId,
          ...body,
        },
        update: body,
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

      return tx.profile.findUniqueOrThrow({
        where: { userId },
        include: {
          progress: true,
        },
      });
    });
  }
}
