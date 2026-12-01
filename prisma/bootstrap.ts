import "dotenv/config";
import bcrypt from "bcryptjs";
import { PrismaPg } from "@prisma/adapter-pg";

import { PrismaClient } from "../src/generated/prisma/client.js";
import { getDatabaseConnectionString } from "../src/config/database.js";

// Bootstrap no destructivo: se puede ejecutar varias veces sobre una base real.
const prisma = new PrismaClient({
    adapter: new PrismaPg({ connectionString: getDatabaseConnectionString() }),
});

const ADMIN_EMAIL = (process.env.ADMIN_EMAIL ?? "admin@rehabhur.com").toLowerCase();
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD ?? "Password123";
const ADMIN_FIRST_NAME = process.env.ADMIN_FIRST_NAME ?? "Usuario";
const ADMIN_LAST_NAME = process.env.ADMIN_LAST_NAME ?? "Administrador";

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
    const adminExists = await prisma.person.findFirst({ where: { role: "admin" } });

    if (!adminExists) {
        const passwordHash = await bcrypt.hash(ADMIN_PASSWORD, 10);
        await prisma.person.create({
            data: {
                firstName: ADMIN_FIRST_NAME,
                lastName: ADMIN_LAST_NAME,
                email: ADMIN_EMAIL,
                dni: process.env.ADMIN_DNI ?? "30000000",
                nationality: "Argentina",
                role: "admin",
                passwordHash,
            },
        });
        console.log(`Admin creado: ${ADMIN_EMAIL}`);
    } else {
        console.log("Ya existe un administrador; no se modificó.");
    }

    for (const exercise of exercises) {
        await prisma.exercise.upsert({
            where: { linkVideo: exercise.linkVideo },
            create: exercise,
            update: {},
        });
    }
    console.log(`${exercises.length} ejercicios base verificados.`);

    const commissions = await prisma.commission.count();
    if (commissions === 0) {
        await prisma.commission.createMany({
            data: [
                { name: "Comisión 2026 - Mañana", year: 2026, turno: "Mañana", cuatrimestre: 1 },
                { name: "Comisión 2026 - Tarde", year: 2026, turno: "Tarde", cuatrimestre: 1 },
            ],
        });
        console.log("Comisiones base creadas.");
    }

    console.log("Bootstrap completado.");
};

main()
    .catch((error) => {
        console.error(error);
        process.exitCode = 1;
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
