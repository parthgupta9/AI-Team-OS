import type { FastifyInstance } from "fastify";
import { authenticate } from "../../middleware/authenticate.js";
import {
  createOrganizationController,
  listOrganizationsController,
} from "./organizations.controller.js";

export async function organizationRoutes(app: FastifyInstance) {
  app.addHook("preHandler", authenticate);

  app.post("/", createOrganizationController);
  app.get("/", listOrganizationsController);
}
