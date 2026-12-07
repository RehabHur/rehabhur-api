import { Router } from "express";
import { StudentController } from "../controllers/student.controller.js";
import { authenticate } from "../lib/authGuard.js";
import { requireRole } from "../middlewares/auth.js";
import { schemaValidator, validateIdParam } from "../middlewares/validate.js";
import {
  createStudentSchema,
  updateStudentSchema,
  assignPatientsToStudentSchema,
} from "../schemas/student.schema.js";

import { StudentRepository } from "../repository/stuents.repository.js";
import { CommissionRepository } from "../repository/comission.repository.js";
import { PatientRepository } from "../repository/patients.repository.js";
import { TeacherRepository } from "../repository/teacher.repository.js";

import { StudentService } from "../services/student.service.js";

const repository = new StudentRepository();
const commissionRepository = new CommissionRepository();
const patientRepository = new PatientRepository();
const teacherRepository = new TeacherRepository();
const service = new StudentService(
  repository,
  commissionRepository,
  patientRepository,
  teacherRepository,
);
const controller = new StudentController(service);
const router = Router();

router.use(authenticate);

router.get("/me/patients", requireRole("estudiante"), controller.findPatients);

router.use(requireRole("admin", "docente"));
const adminOnly = requireRole("admin");

router
  .get("/", controller.findAll)
  .get("/:id", validateIdParam, controller.findById)
  .post("/", adminOnly, schemaValidator(createStudentSchema), controller.create)
  .post(
    "/:id/patients",
    schemaValidator(assignPatientsToStudentSchema),
    controller.addPatients,
  )
  .patch(
    "/:id",
    adminOnly,
    validateIdParam,
    schemaValidator(updateStudentSchema),
    controller.update,
  )
  .delete("/:id", adminOnly, validateIdParam, controller.delete)
  .delete(
    "/:id/patients",
    schemaValidator(assignPatientsToStudentSchema),
    controller.removePatients,
  );

export default router;
