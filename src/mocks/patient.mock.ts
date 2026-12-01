import type { Patient } from "../models/patient.model.js";

export const patients: Patient[] = [
  {
    id: 1,
    name: "Lucía",
    last_name: "Fernández",
    email: "lucia.fernandez.pac@ejemplo.com",
    dni: "37654321",
    students: [],
  },
  {
    id: 2,
    name: "Mateo",
    last_name: "García",
    email: "mateo.garcia.pac@ejemplo.com",
    dni: "39556677",
    students: [],
  },
  {
    id: 3,
    name: "Camila",
    last_name: "Torres",
    email: "camila.torres.pac@ejemplo.com",
    dni: "36778899",
    students: [],
  },
];

// Pacientes adicionales para probar listados y paginación.
for (let index = 1; index <= 50; index += 1) {
  patients.push({
    id: patients.length + 1,
    name: `Paciente ${index}`,
    last_name: "De Prueba",
    email: `paciente.prueba${index}@rehabhur.com`,
    dni: String(47_000_000 + index),
  });
}
