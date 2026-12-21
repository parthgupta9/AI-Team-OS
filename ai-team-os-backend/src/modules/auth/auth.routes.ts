import type { FastifyInstance } from "fastify";
import { authenticate } from "../../middleware/authenticate.js";
import {
  loginController,
  logoutController,
  meController,
  registerController,
} from "./auth.controller.js";

export async function authRoutes(app: FastifyInstance) {
  app.post("/register", registerController);
  app.post("/login", loginController);
  app.get("/me", { preHandler: [authenticate] }, meController);
  app.post("/logout", { preHandler: [authenticate] }, logoutController);
}
