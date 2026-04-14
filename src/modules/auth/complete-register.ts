import { prisma } from "@/lib/db";

type CompleteRegisterUser = {
  id: string;
  name: string;
  image?: string | null;
};

export const completeRegister = async (user: CompleteRegisterUser) =>
  prisma.$transaction(async (tx) => {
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
