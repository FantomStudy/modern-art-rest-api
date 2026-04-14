import {
  ProfilePlain,
  ProfilePlainInputUpdate,
  ProfileRelations,
} from "@/generated/prismabox/Profile";
import { t, UnwrapSchema } from "elysia";

export const ProfileModel = {
  profile: t.Composite([ProfilePlain, t.Pick(ProfileRelations, ["progress"])]),
  profileUpdate: ProfilePlainInputUpdate,
} as const;

export type ProfileModel = {
  [k in keyof typeof ProfileModel]: UnwrapSchema<(typeof ProfileModel)[k]>;
};
