import { Router } from "express";

import { PatientController } from "../controllers/patient.controller.js";
import { authenticate } from "../lib/authGuard.js";
import { requireRole } from "../middlewares/auth.js";
import { schemaValidator, validateIdParam } from "../middlewares/validate.js";
import { PatientRepository } from "../repository/patients.repository.js";
import {
  createPatientSchema,
  updatePatientSchema,
  assignStudentsToPatientSchema,
} from "../schemas/patient.schema.js";
import { PatientService } from "../services/patient.service.js";

const repository = new PatientRepository();
const service = new PatientService(repository);
const controller = new PatientController(service);
const router = Router();

router.use(authenticate);

const staffOnly = requireRole("admin", "docente");

router
  .get("/", staffOnly, controller.findAll)
  .get("/:id", staffOnly, validateIdParam, controller.findById)
  .get("/:id/programs", validateIdParam, controller.findPrograms)
  .post("/", staffOnly, schemaValidator(createPatientSchema), controller.create)
  .post(
    "/:id/student",
    staffOnly,
    validateIdParam,
    schemaValidator(assignStudentsToPatientSchema),
    controller.addStudents,
  )
  .patch(
    "/:id",
    staffOnly,
    validateIdParam,
    schemaValidator(updatePatientSchema),
    controller.update,
  )
  .delete("/:id", staffOnly, validateIdParam, controller.delete)
  .delete(
    "/:id/student",
    staffOnly,
    validateIdParam,
    schemaValidator(assignStudentsToPatientSchema),
    controller.removeStudents,
  );

export default router;
