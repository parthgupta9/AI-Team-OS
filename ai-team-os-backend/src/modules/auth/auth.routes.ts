import type { FastifyInstance } from "fastify";
import { authenticate } from "../../middleware/authenticate.js";
import {
  loginController,
  meController,
  registerController,
} from "./auth.controller.js";

export async function authRoutes(app: FastifyInstance) {
  app.post("/register", registerController);
  app.post("/login", loginController);
  app.get("/me", { preHandler: [authenticate] }, meController);
}
