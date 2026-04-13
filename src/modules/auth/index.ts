import { auth } from "@/lib/auth";
import { Elysia } from "elysia";

export const authPlugin = new Elysia().mount(auth.handler).macro({
  auth: {
    async resolve({ request, status }) {
      const session = await auth.api.getSession({
        headers: request.headers,
      });

      if (!session) return status(401);
      return { user: session.user, session };
    },
  },
});
