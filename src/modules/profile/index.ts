import { Elysia } from "elysia";
import { authPlugin } from "../auth";
import { ErrorDto } from "@/lib/http";
import { ProfileModel } from "./model";
import { ProfileService } from "./service";

export const profilePlugin = new Elysia({ prefix: "/profile", detail: { tags: ["Profile"] } })
  .use(authPlugin)
  .get("/me", ({ user }) => ProfileService.getProfile(user.id), {
    requiredAuth: true,
    response: {
      200: ProfileModel.profile,
      404: ErrorDto,
    },
    detail: {
      summary: "Get my profile",
    },
  })
  .patch("/me", ({ user, body }) => ProfileService.updateProfile(user.id, body), {
    requiredAuth: true,
    body: ProfileModel.profileUpdate,
    response: {
      200: ProfileModel.profile,
      400: ErrorDto,
    },
    detail: {
      summary: "Create or update my profile",
    },
  });
