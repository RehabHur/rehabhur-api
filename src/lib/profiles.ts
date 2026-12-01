import type { Prisma, Role } from "../generated/prisma/client.js";

export interface PersonIdentity {
    id: number;
    firstName: string;
    lastName: string;
    email: string;
    dni: string;
    role: Role;
}

const profileData = (person: PersonIdentity) => ({
    personId: person.id,
    name: person.firstName,
    last_name: person.lastName,
    email: person.email,
    dni: person.dni,
});

/**
 * Mantiene sincronizado el perfil (Student/Teacher/Patient) asociado a una
 * persona. Se usa dentro de una transacción al crear o actualizar personas.
 */
export async function syncProfile(
    tx: Prisma.TransactionClient,
    person: PersonIdentity,
): Promise<void> {
    const data = profileData(person);

    switch (person.role) {
        case "estudiante":
            await tx.student.upsert({
                where: { personId: person.id },
                create: data,
                update: data,
            });
            break;
        case "docente":
            await tx.teacher.upsert({
                where: { personId: person.id },
                create: data,
                update: data,
            });
            break;
        case "paciente":
            await tx.patient.upsert({
                where: { personId: person.id },
                create: data,
                update: data,
            });
            break;
        default:
            break;
    }

    // Si la persona cambió de rol, eliminamos los perfiles de los otros roles.
    if (person.role !== "estudiante") {
        await tx.student.deleteMany({ where: { personId: person.id } });
    }
    if (person.role !== "docente") {
        await tx.teacher.deleteMany({ where: { personId: person.id } });
    }
    if (person.role !== "paciente") {
        await tx.patient.deleteMany({ where: { personId: person.id } });
    }
}
