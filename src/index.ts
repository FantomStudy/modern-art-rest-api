import openapi from "@elysiajs/openapi";
import { Elysia } from "elysia";
import { authPlugin } from "./modules/auth";
import { OpenAPI } from "./lib/auth";

const APP_PORT = process.env.PORT || 3000;

const app = new Elysia()
  .use(
    openapi({
      scalar: {
        theme: "deepSpace",
        customCss: "",
      },
      documentation: {
        components: await OpenAPI.components,
        paths: await OpenAPI.getPaths(),
      },
    }),
  )
  .use(authPlugin)
  .listen(APP_PORT);

console.log(`🦊 Elysia is running at http://${app.server?.hostname}:${app.server?.port}`);
