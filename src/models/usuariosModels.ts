import { prisma } from "../config/prisma.js";
import type { Prisma } from "../generated/prisma/client.js";

//Campos que se pueden mostrar:
  const camposPublicos = {
    id: true,
    email: true,
    rol: true,
    activo: true,
    id_empleado: true,
    creado_en: true,
    actualizado_en: true,
    empleado: {
      select: {
        nombre: true, apellido: true, puesto: true }
      }
  } as const; 

  class UsuariosModel {
    //Para register: crea el usuario y devuelve solo los campos públicos
    async crear(datos: Prisma.UsuarioUncheckedCreateInput) {
        return await prisma.usuario.create({
            data: datos,
            select: camposPublicos,
        });
    }

    //Para login: trae la contraseña (hash) para compararla y el empleado para ver si está activo
    async obtenerPorEmail(email: string) {
        return await prisma.usuario.findUnique({
            where: { email },
            include: { empleado: true },
        });
    }

    //Para GET: todos los usuarios activos
    async obtenerTodos() {
        return await prisma.usuario.findMany({
            where: { activo: true },
            select: camposPublicos,
        });
    }

    //Para GET /:id: un usuario por id, solo si está activo
    async obtenerDetalle(id: number) {
        return await prisma.usuario.findFirst({
            where: { id, activo: true },
            select: camposPublicos,
        });
    }

    //Uso interno (PUT, PATCH, DELETE): registro completo, con contraseña. Nunca se envía en la rta.
    async obtenerPorId(id: number) {
        return await prisma.usuario.findUnique({
            where: { id },
        });
    }

    //Para PUT y PATCH: Prisma solo modifica los campos que vienen en "datos":
    async actualizar(id: number, datos: Prisma.UsuarioUncheckedUpdateInput) {
        return await prisma.usuario.update({
            where: { id },
            data: datos,
            select: camposPublicos,
        });
    }

    //DELETE: baja lógica
    async eliminar(id: number) {
        return await prisma.usuario.update({
            where: { id },
            data: { activo: false},
        });
    }

    async obtenerParaToken(id: number) {
        return await prisma.usuario.findUnique({
            where: { id },
            select: { 
                id: true, email: true, rol: true, activo: true, id_empleado: true,
                empleado: { select: { activo: true } }
            },
        });
    }
  }

  export default new UsuariosModel()