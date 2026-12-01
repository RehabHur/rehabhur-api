import { Router } from "express";

import { ProgramController } from "../controllers/program.controller.js";
import { requireAuth } from "../middlewares/auth.js";
import { requireRole } from "../middlewares/auth.js";
import { schemaValidator, validateIdParam } from "../middlewares/validate.js";
import {
  assignPatientSchema,
  createProgramSchema,
  updateProgramSchema,
  updateProgramStatusSchema,
} from "../schemas/program.schema.js";
import { ProgramRepository } from "../repository/program.repository.js";
import { ExerciseRepository } from "../repository/exercises.repository.js";
import { UserRepository } from "../repository/users.repository.js";
import { ProgramService } from "../services/program.service.js";
import { UserService } from "../services/user.service.js";

const repository = new ProgramRepository();
const exerciseRepository = new ExerciseRepository();
const service = new ProgramService(repository, exerciseRepository);
const userService = new UserService(new UserRepository());
const controller = new ProgramController(service);
const router = Router();

router.use(requireAuth(userService));

const creatorsOnly = requireRole("admin", "docente", "estudiante");

router
  .get("/", controller.findAll)
  .get("/:id", validateIdParam, controller.findById)
  .post("/", creatorsOnly, schemaValidator(createProgramSchema), controller.create)
  .patch(
    "/:id/status",
    validateIdParam,
    schemaValidator(updateProgramStatusSchema),
    controller.updateStatus,
  )
  .post(
    "/:id/assign",
    validateIdParam,
    schemaValidator(assignPatientSchema),
    controller.assignPatient,
  )
  .delete("/:id/patients/:patientId", validateIdParam, controller.unassignPatient)
  .patch(
    "/:id",
    validateIdParam,
    schemaValidator(updateProgramSchema),
    controller.update,
  )
  .delete("/:id", validateIdParam, controller.delete);

export default router;
