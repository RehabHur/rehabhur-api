import { requireAuth } from "../middlewares/auth.js";
import { UserRepository } from "../repository/users.repository.js";
import { UserService } from "../services/user.service.js";

// Instancia única compartida por todos los routers protegidos.
export const userService = new UserService(new UserRepository());

export const authenticate = requireAuth(userService);
