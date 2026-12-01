import { beforeAll, describe, expect, it } from "vitest";
import request from "supertest";

import app from "./app.js";

const ADMIN = { email: "admin@rehabhur.com", password: "Password123" };

let token = "";
let sequence = 0;

const unique = () => {
  sequence += 1;
  return `${Date.now()}${sequence}`;
};

const api = () => ({
  get: (path: string) => request(app).get(path).set("Authorization", `Bearer ${token}`),
  post: (path: string) => request(app).post(path).set("Authorization", `Bearer ${token}`),
  patch: (path: string) => request(app).patch(path).set("Authorization", `Bearer ${token}`),
  delete: (path: string) => request(app).delete(path).set("Authorization", `Bearer ${token}`),
});

beforeAll(async () => {
  const response = await request(app)
    .post("/api/v1/auth/signin")
    .send(ADMIN);

  token = response.body.accessToken as string;
  expect(token).toEqual(expect.any(String));
});

describe("API de rehabilitación", () => {
  it("responde con la salud del servidor", async () => {
    const response = await request(app).get("/health");

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ message: "Servidor funcionando" });
  });

  it("mantiene disponible la ruta raíz de salud", async () => {
    const response = await request(app).get("/");
    expect(response.status).toBe(200);
    expect(response.body.message).toBe("Servidor funcionando");
  });

  it("protege las rutas privadas sin token", async () => {
    const response = await request(app).get("/api/v1/exercises");

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe("UNAUTHORIZED");
  });

  it("devuelve la lista de ejercicios autenticado", async () => {
    const response = await api().get("/api/v1/exercises");

    expect(response.status).toBe(200);
    expect(Array.isArray(response.body.data)).toBe(true);
    expect(response.body.data.length).toBeGreaterThan(0);
    expect(response.body.data[0]).toHaveProperty("id");
    expect(response.body.data[0]).toHaveProperty("name");
  });

  it("permite crear, consultar, actualizar y eliminar docentes", async () => {
    const suffix = unique();
    const created = await api().post("/api/v1/teachers").send({
      name: "Docente de prueba",
      last_name: "Temporal",
      email: `docente.prueba.${suffix}@example.com`,
      dni: `9${suffix.slice(-7)}`,
    });

    expect(created.status).toBe(201);
    expect(created.body).toMatchObject({
      name: "Docente de prueba",
      last_name: "Temporal",
    });

    const id = created.body.id as number;
    const found = await api().get(`/api/v1/teachers/${id}`);
    expect(found.status).toBe(200);
    expect(found.body.id).toBe(id);

    const updated = await api()
      .patch(`/api/v1/teachers/${id}`)
      .send({ name: "Docente actualizado" });
    expect(updated.status).toBe(200);
    expect(updated.body.name).toBe("Docente actualizado");

    const deleted = await api().delete(`/api/v1/teachers/${id}`);
    expect(deleted.status).toBe(204);
    expect((await api().get(`/api/v1/teachers/${id}`)).status).toBe(404);
  });

  it("devuelve errores consistentes para entradas inválidas", async () => {
    const invalidId = await api().get("/api/v1/teachers/no-es-un-id");
    expect(invalidId.status).toBe(400);
    expect(invalidId.body.error.code).toBe("INVALID_ID");

    const invalidBody = await api()
      .post("/api/v1/teachers")
      .send({ email: "no-es-un-correo" });
    expect(invalidBody.status).toBe(400);
    expect(invalidBody.body.error.code).toBe("VALIDATION_ERROR");
    expect(invalidBody.body.error.details).toBeInstanceOf(Array);
  });

  it("expone y valida las rutas de pacientes", async () => {
    const patients = await api().get("/api/v1/patients");
    expect(patients.status).toBe(200);
    expect(patients.body.data.length).toBeGreaterThan(0);

    const first = patients.body.data[0];
    const updated = await api()
      .patch(`/api/v1/patients/${first.id}`)
      .send({ name: "Paciente temporal" });
    expect(updated.status).toBe(200);
    expect(updated.body.name).toBe("Paciente temporal");

    const restored = await api()
      .patch(`/api/v1/patients/${first.id}`)
      .send({ name: first.name });
    expect(restored.body.name).toBe(first.name);

    const invalidUpdate = await api()
      .patch(`/api/v1/patients/${first.id}`)
      .send({ email: "correo-inválido" });
    expect(invalidUpdate.status).toBe(400);
    expect(invalidUpdate.body.error.code).toBe("VALIDATION_ERROR");
  });

  it("permite crear, consultar, actualizar y eliminar personas", async () => {
    const suffix = unique();
    const created = await api().post("/api/v1/persons").send({
      firstName: "Persona",
      lastName: "De Prueba",
      dni: `8${suffix.slice(-7)}`,
      email: `persona.prueba.${suffix}@example.com`,
      nationality: "Argentina",
      role: "estudiante",
      password: "Password123",
    });

    expect(created.status).toBe(201);
    expect(created.body).toMatchObject({
      firstName: "Persona",
      lastName: "De Prueba",
      role: "estudiante",
    });

    const id = created.body.id as number;
    const updated = await api()
      .patch(`/api/v1/persons/${id}`)
      .send({ lastName: "Actualizada" });
    expect(updated.status).toBe(200);
    expect(updated.body.lastName).toBe("Actualizada");
    expect(updated.body.nationality).toBe("Argentina");

    const deleted = await api().delete(`/api/v1/persons/${id}`);
    expect(deleted.status).toBe(204);
    expect((await api().get(`/api/v1/persons/${id}`)).status).toBe(404);
  });

  it("pagina los listados con page y limit", async () => {
    const firstPage = await api().get("/api/v1/persons?page=1&limit=2");
    const secondPage = await api().get("/api/v1/persons?page=2&limit=2");

    expect(firstPage.status).toBe(200);
    expect(firstPage.body.data).toHaveLength(2);
    expect(firstPage.body.meta).toMatchObject({
      page: 1,
      limit: 2,
      hasPreviousPage: false,
    });
    expect(secondPage.body.data[0].id).not.toBe(firstPage.body.data[0].id);
  });

  it("mantiene único el email del administrador en el listado de personas", async () => {
    const response = await api().get("/api/v1/persons?search=admin%40rehabhur.com");

    expect(response.status).toBe(200);
    expect(response.body.data).toHaveLength(1);
  });

  it("usa page=1 y limit=10 por defecto", async () => {
    const response = await api().get("/api/v1/teachers");

    expect(response.status).toBe(200);
    expect(response.body.meta).toMatchObject({ page: 1, limit: 10 });
  });

  it("rechaza parámetros de paginación inválidos", async () => {
    const invalidPage = await api().get("/api/v1/patients?page=0");
    expect(invalidPage.status).toBe(400);
    expect(invalidPage.body.error.code).toBe("INVALID_PAGINATION");

    const invalidLimit = await api().get("/api/v1/exercises?limit=101");
    expect(invalidLimit.status).toBe(400);
    expect(invalidLimit.body.error.code).toBe("INVALID_PAGINATION");
  });

  it("devuelve una página vacía cuando se supera el total", async () => {
    const response = await api().get("/api/v1/teachers?page=999&limit=10");

    expect(response.status).toBe(200);
    expect(response.body.data).toHaveLength(0);
    expect(response.body.meta.hasNextPage).toBe(false);
  });

  it("devuelve las opciones para el formulario de ejercicios", async () => {
    const [regions, motionTypes, materials] = await Promise.all([
      api().get("/api/v1/options/body-regions"),
      api().get("/api/v1/options/motion-types"),
      api().get("/api/v1/options/materials"),
    ]);

    for (const response of [regions, motionTypes, materials]) {
      expect(response.status).toBe(200);
      expect(response.body.length).toBeGreaterThan(0);
      expect(response.body[0]).toHaveProperty("id");
      expect(response.body[0]).toHaveProperty("label");
    }
  });

  it("impide que un usuario sin rol admin cree personas", async () => {
    const patientSession = await request(app)
      .post("/api/v1/auth/signin")
      .send({ email: "paciente@rehabhur.com", password: "Password123" });

    const suffix = unique();
    const response = await request(app)
      .post("/api/v1/persons")
      .set("Authorization", `Bearer ${patientSession.body.accessToken}`)
      .send({
        firstName: "No",
        lastName: "Permitido",
        dni: `7${suffix.slice(-7)}`,
        email: `no.permitido.${suffix}@example.com`,
        nationality: "Argentina",
        role: "paciente",
      });

    expect(response.status).toBe(403);
    expect(response.body.error.code).toBe("FORBIDDEN");
  });

  it("devuelve un error normalizado para rutas inexistentes", async () => {
    const response = await request(app).get("/api/v1/recurso-inexistente");

    expect(response.status).toBe(404);
    expect(response.body.error.code).toBe("ROUTE_NOT_FOUND");
  });
});
