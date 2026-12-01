import { Router } from "express";
import { PersonController } from "../controllers/person.controller.js";
import { authenticate } from "../lib/authGuard.js";
import { requireRole } from "../middlewares/auth.js";
import { schemaValidator, validateIdParam } from "../middlewares/validate.js";
import { createPersonSchema, updatePersonSchema } from "../schemas/person.schema.js";
import { PersonRepository } from "../repository/persons.repository.js";
import { PersonService } from "../services/person.service.js";

const repository = new PersonRepository();
const service = new PersonService(repository);
const controller = new PersonController(service);
const router = Router();

router.use(authenticate);

const adminOnly = requireRole("admin");

router
  .get("/", adminOnly, controller.findAll)
  .get("/:id", adminOnly, validateIdParam, controller.findById)
  .post("/", adminOnly, schemaValidator(createPersonSchema), controller.create)
  .patch("/:id", adminOnly, validateIdParam, schemaValidator(updatePersonSchema), controller.update)
  .delete("/:id", adminOnly, validateIdParam, controller.delete);

export default router;
