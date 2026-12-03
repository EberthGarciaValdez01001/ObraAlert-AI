import { seedDatabase } from "@/lib/seed";

seedDatabase({ force: true });
console.log("Base de datos reiniciada con datos de prueba.");
console.log("Archivo: data/obraalert.db");
