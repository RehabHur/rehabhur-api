import { Router } from "express";
import { TeacherController } from "../controllers/teacher.controller.js";
import { authenticate } from "../lib/authGuard.js";
import { requireRole } from "../middlewares/auth.js";
import { schemaValidator, validateIdParam } from "../middlewares/validate.js";
import {
  createTeacherSchema,
  updateTeacherSchema,
  teacherCommissionsSchema,
} from "../schemas/teacher.schema.js";
import { TeacherRepository } from "../repository/teacher.repository.js";
import { CommissionRepository } from "../repository/comission.repository.js";
import { TeacherService } from "../services/teacher.service.js";

const repository = new TeacherRepository();
const commissionRepository = new CommissionRepository();
const service = new TeacherService(repository, commissionRepository);
const controller = new TeacherController(service);
const router = Router();

router.use(authenticate);
router.use(requireRole("admin", "docente"));

router
  .get("/", controller.findAll)
  .get("/:id", validateIdParam, controller.findById)
  .post("/", schemaValidator(createTeacherSchema), controller.create)
  .post(
    "/:id/commissions",
    validateIdParam,
    schemaValidator(teacherCommissionsSchema),
    controller.addCommissions,
  )
  .patch(
    "/:id",
    validateIdParam,
    schemaValidator(updateTeacherSchema),
    controller.update,
  )
  .delete("/:id", validateIdParam, controller.delete)
  .delete(
    "/:id/commissions",
    validateIdParam,
    schemaValidator(teacherCommissionsSchema),
    controller.removeCommissions,
  );

export default router;
