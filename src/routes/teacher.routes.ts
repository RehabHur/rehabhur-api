import { Router } from "express";
import { TeacherController } from "../controllers/teacher.controller.js";
import { authenticate } from "../lib/authGuard.js";
import { requireRole } from "../middlewares/auth.js";
import { schemaValidator, validateIdParam } from "../middlewares/validate.js";
import {
  createTeacherSchema,
  updateTeacherSchema,
  teacherCommissionsSchema,
  teacherAssignPatientsSchema
} from "../schemas/teacher.schema.js";
import { TeacherRepository } from "../repository/teacher.repository.js";
import { CommissionRepository } from "../repository/comission.repository.js";
import { StudentRepository } from "../repository/stuents.repository.js";
import { PatientRepository } from "../repository/patients.repository.js";
import { TeacherService } from "../services/teacher.service.js";

const repository = new TeacherRepository();
const commissionRepository = new CommissionRepository();
const studentRepository = new StudentRepository();
const patientRepository = new PatientRepository()
const service = new TeacherService(repository, commissionRepository, studentRepository, patientRepository);
const controller = new TeacherController(service);
const router = Router();

router.use(authenticate);



const staffOnly = requireRole("admin", "docente");
const adminOnly = requireRole("admin");
const docenteOnly = requireRole("docente");

router
  .get("/", staffOnly, controller.findAll)
  .get("/:id", staffOnly, validateIdParam, controller.findById)
  .post("/", adminOnly, schemaValidator(createTeacherSchema), controller.create)
  .post(
    "/:id/commissions",
    adminOnly,
    validateIdParam,
    schemaValidator(teacherCommissionsSchema),
    controller.addCommissions,
  )
  .post(
    "/students/:id/patients",
    docenteOnly,
    validateIdParam,
    schemaValidator(teacherAssignPatientsSchema),
    controller.assignPatientsToStudent,
  )
  .patch(
    "/:id",
    staffOnly,
    validateIdParam,
    schemaValidator(updateTeacherSchema),
    controller.update,
  )
  .delete("/:id", adminOnly, validateIdParam, controller.delete)
  .delete(
    "/:id/commissions",
    adminOnly,
    validateIdParam,
    schemaValidator(teacherCommissionsSchema),
    controller.removeCommissions,
  )
  .delete(
    "/students/:id/patients",
    docenteOnly,
    validateIdParam,
    schemaValidator(teacherAssignPatientsSchema),
    controller.removePatientsFromStudent,
  );

export default router;
