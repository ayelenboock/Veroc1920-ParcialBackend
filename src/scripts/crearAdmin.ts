// Crea el PRIMER usuario administrador.
// Hace falta porque /register solo lo puede usar un ADMIN: sin este script nadie podría crear el primero.
// Uso: npm run crear-admin -- <email> <contraseña> <id_empleado>
// Ej.: npm run crear-admin -- pablo.acosta@distribuidora.com ClaveSegura123 9
import bcrypt from "bcrypt";
import { prisma } from "../config/prisma.js";

const [email, password, idEmpleado] = process.argv.slice(2);

if (!email || !password || !idEmpleado) {
  console.error("Uso: npm run crear-admin -- <email> <contraseña> <id_empleado>");
  process.exit(1);
}
if (password.length < 8) {
  console.error("La contraseña debe tener al menos 8 caracteres");
  process.exit(1);
}

try {
  const empleado = await prisma.empleado.findUnique({ where: { id_empleado: Number(idEmpleado) } });
  if (!empleado || !empleado.activo) {
    throw new Error(`El empleado ${idEmpleado} no existe o está dado de baja`);
  }

  const usuario = await prisma.usuario.create({
    data: {
      email,
      password: await bcrypt.hash(password, 10),
      id_empleado: empleado.id_empleado,
      rol: "ADMIN"
    },
    select: { id: true, email: true, rol: true }
  });

  console.log(`Administrador creado: ${usuario.email} (id ${usuario.id}) para ${empleado.nombre} ${empleado.apellido}`);
} catch (err) {
  console.error("No se pudo crear el administrador:", err instanceof Error ? err.message : err);
  process.exitCode = 1;
} finally {
  await prisma.$disconnect();
}
