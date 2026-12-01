import "dotenv/config";
import bcrypt from "bcryptjs";
import { PrismaPg } from "@prisma/adapter-pg";

import { PrismaClient } from "../src/generated/prisma/client.js";
import { getDatabaseConnectionString } from "../src/config/database.js";

const prisma = new PrismaClient({
    adapter: new PrismaPg({ connectionString: getDatabaseConnectionString() }),
});

const PASSWORD = "Password123";

const exercises = [
    {
        name: "Estiramiento Gato-Camello",
        bodyRegion: "Columna",
        motionType: "Flexión y extensión",
        material: "Colchoneta",
        linkVideo: "https://www.youtube.com/watch?v=0U1X0m1n0QY",
        instructions: "En cuadrupedia, alterná flexión y extensión de la columna lentamente.",
    },
    {
        name: "Puente glúteo isométrico",
        bodyRegion: "Cadera",
        motionType: "Extensión de cadera",
        material: "Colchoneta",
        linkVideo: "https://www.youtube.com/watch?v=1U1X0m1n0QY",
        instructions: "Elevá la cadera y mantené la posición sin arquear la zona lumbar.",
    },
    {
        name: "Puente con Banda Elástica",
        bodyRegion: "Piernas",
        motionType: "Abducción",
        material: "Banda elástica",
        linkVideo: "https://www.youtube.com/watch?v=2U1X0m1n0QY",
        instructions: "Con la banda sobre las rodillas, empujá hacia afuera sin perder alineación.",
    },
    {
        name: "Plancha isométrica modificada",
        bodyRegion: "Core",
        motionType: "Estabilización",
        material: "Colchoneta",
        linkVideo: "https://www.youtube.com/watch?v=3U1X0m1n0QY",
        instructions: "Apoyá rodillas y antebrazos manteniendo el abdomen activo.",
    },
    {
        name: "Flexión de pierna al pecho",
        bodyRegion: "Zona lumbar",
        motionType: "Flexión lumbar",
        material: "Colchoneta",
        linkVideo: "https://www.youtube.com/watch?v=4U1X0m1n0QY",
        instructions: "Acostado, llevá una rodilla al pecho y sostené unos segundos.",
    },
    {
        name: "Rotación externa de hombro",
        bodyRegion: "Hombros",
        motionType: "Rotación externa",
        material: "Banda elástica",
        linkVideo: "https://www.youtube.com/watch?v=5U1X0m1n0QY",
        instructions: "Con el codo pegado al cuerpo, rotá el antebrazo hacia afuera.",
    },
];

const main = async (): Promise<void> => {
    const passwordHash = await bcrypt.hash(PASSWORD, 10);

    // Borrado en orden de dependencias para poder re-ejecutar el seed.
    await prisma.programAssignment.deleteMany();
    await prisma.programExercise.deleteMany();
    await prisma.program.deleteMany();
    await prisma.refreshToken.deleteMany();
    await prisma.person.deleteMany();
    await prisma.commission.deleteMany();
    await prisma.exercise.deleteMany();

    const commissionMorning = await prisma.commission.create({
        data: {
            name: "Comisión 2026 - Mañana",
            year: 2026,
            turno: "Mañana",
            cuatrimestre: 1,
        },
    });

    const commissionAfternoon = await prisma.commission.create({
        data: {
            name: "Comisión 2026 - Tarde",
            year: 2026,
            turno: "Tarde",
            cuatrimestre: 1,
        },
    });

    const admin = await prisma.person.create({
        data: {
            firstName: "Usuario",
            lastName: "Administrador",
            email: "admin@rehabhur.com",
            dni: "30111222",
            nationality: "Argentina",
            role: "admin",
            passwordHash,
        },
    });

    const teacher = await prisma.person.create({
        data: {
            firstName: "Nadia",
            lastName: "Docente",
            email: "docente@rehabhur.com",
            dni: "28333444",
            nationality: "Argentina",
            role: "docente",
            passwordHash,
            teacher: {
                create: {
                    name: "Nadia",
                    last_name: "Docente",
                    email: "docente@rehabhur.com",
                    dni: "28333444",
                    commissions: { connect: { id: commissionMorning.id } },
                },
            },
        },
        include: { teacher: true },
    });

    const student = await prisma.person.create({
        data: {
            firstName: "Elena",
            lastName: "Estudiante",
            email: "estudiante@rehabhur.com",
            dni: "40111222",
            nationality: "Argentina",
            role: "estudiante",
            passwordHash,
            student: {
                create: {
                    name: "Elena",
                    last_name: "Estudiante",
                    email: "estudiante@rehabhur.com",
                    dni: "40111222",
                    commissionId: commissionMorning.id,
                },
            },
        },
        include: { student: true },
    });

    const patient = await prisma.person.create({
        data: {
            firstName: "Carlos",
            lastName: "Paciente",
            email: "paciente@rehabhur.com",
            dni: "22222333",
            nationality: "Argentina",
            role: "paciente",
            passwordHash,
            patient: {
                create: {
                    name: "Carlos",
                    last_name: "Paciente",
                    email: "paciente@rehabhur.com",
                    dni: "22222333",
                },
            },
        },
        include: { patient: true },
    });

    const secondPatient = await prisma.person.create({
        data: {
            firstName: "Martina",
            lastName: "Rodríguez",
            email: "martina@rehabhur.com",
            dni: "23444555",
            nationality: "Argentina",
            role: "paciente",
            passwordHash,
            patient: {
                create: {
                    name: "Martina",
                    last_name: "Rodríguez",
                    email: "martina@rehabhur.com",
                    dni: "23444555",
                },
            },
        },
        include: { patient: true },
    });

    if (student.student && patient.patient) {
        await prisma.student.update({
            where: { id: student.student.id },
            data: { patients: { connect: [{ id: patient.patient.id }, { id: secondPatient.patient!.id }] } },
        });
    }

    await prisma.exercise.createMany({ data: exercises, skipDuplicates: true });

    console.log("Seed completado");
    console.log(`Admin: ${admin.email} / ${PASSWORD}`);
    console.log(`Docente: ${teacher.email} / ${PASSWORD}`);
    console.log(`Estudiante: ${student.email} / ${PASSWORD}`);
    console.log(`Paciente: ${patient.email} / ${PASSWORD}`);
    console.log(
        `Comisiones: ${commissionMorning.name}, ${commissionAfternoon.name}`,
    );
};

main()
    .catch((error) => {
        console.error(error);
        process.exitCode = 1;
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
