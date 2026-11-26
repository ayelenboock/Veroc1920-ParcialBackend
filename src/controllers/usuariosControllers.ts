import { prisma } from "../config/prisma.js";
import type { Request, Response, NextFunction } from 'express';
import bcrypt from "bcrypt";
import { generarToken } from "../helpers/autenticacion.js";
import type { Prisma} from '../generated/prisma/client.js'
import type { Rol } from '../generated/prisma/enums.js';
import { crearError } from "../utils/crearError.js";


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

  //Traduce el puesto (texto libre) a un rol (enum) para la base de datos
  function rolPorPuesto(puesto: string): Rol {
    const p = puesto.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, ""); // Saca acentos
    if (p.includes('gerente')) return 'ADMIN';
    if (p.includes('administrativ')) return 'ADMINISTRATIVO';
    if (p.includes('deposito')) return 'DEPOSITO';
    if (p.includes('repart')) return 'REPARTIDOR';
    if (p.includes('cajer')) return 'CAJERO';
    return 'VENDEDOR';
  }

  class UsuariosController {
    //Método POST para registrar un nuevo usuario
    async register(req: Request, res: Response, next: NextFunction) {
      try {
        const { email, password, id_empleado } = req.body;

        const empleado = await prisma.empleado.findUnique({
          where: { id_empleado: Number(id_empleado) },
        });

        if (!empleado || !empleado.activo) {
          throw crearError(400, "Empleado no encontrado o inactivo");
        }

        const usuario = await prisma.usuario.create({
          data: {
            email,
            password: await bcrypt.hash(password, 10),
            id_empleado: empleado.id_empleado,
            rol: rolPorPuesto(empleado.puesto),
          },
          select: camposPublicos,
        });

        return res.status(201).json({
          mensaje: "Usuario creado correctamente",
          usuario,
        });
      } catch (err) {
        next(err); // Pasa el error al middleware global de errores
      }
    }

    //Método POST para login de usuario
    async login(req: Request, res: Response, next: NextFunction) {
      try {
        const { email, password } = req.body;

        const usuario = await prisma.usuario.findUnique({
          where: { email },
          include: { empleado: true },
        });

        //Primero la contraseña, mismo estado si no existe o no coincide, para no dar pistas a un atacante.
        if (!usuario || !(await bcrypt.compare(password, usuario.password))) {
          return res.status(401).json({
            error: "Credenciales inválidas",
          });
        }

        //Segundo, el estado del usuario y del empleado.

        if (!usuario.activo || (usuario.empleado && !usuario.empleado.activo)) {
          return res.status(403).json({ error: "Usuario inactivo" });
        }

        const token = generarToken(usuario.id, usuario.email, usuario.rol);
        const { password: _omitida, ...usuarioSeguro } = usuario;

        return res.status(200).json({
          mensaje: "Login exitoso",
          token,
          usuario: usuarioSeguro,
        });
      } catch (err) {
        next(err); // Pasa el error al middleware global de errores
      }
    }

    //Método GET para consultar todos los usuarios activos
    async consultar(req: Request, res: Response, next: NextFunction) {
      try {
        const usuarios = await prisma.usuario.findMany({
          where: { activo: true },
          select: camposPublicos,
        });

        return res.status(200).json({
          total: usuarios.length,
          usuarios,
        });
      } catch (err) {
        next(err); // Pasa el error al middleware global de errores
      }
    }

    //GET para consultar un usuario por id, solo si está activo
    async consultarDetalle(req: Request, res: Response, next: NextFunction) {
      try {
        const id = Number(req.params.id);

        const usuario = await prisma.usuario.findFirst({
          where: { id, activo: true },
          select: camposPublicos,
        });

        if (!usuario) {
          return res.status(404).json({ error: "Usuario no encontrado" });
        }

        return res.status(200).json(usuario);
      } catch (err) {
        next(err); // Pasa el error al middleware global de errores
      }
    }

    //Método PUT para actualizar un usuario existente. Solo ADMIN
    async actualizar(req: Request, res: Response, next: NextFunction) {
      try {
        const id = Number(req.params.id);
        const { email, password, rol, activo } = req.body;

        const usuario = await prisma.usuario.findUnique({
          where: { id },
        });

        if (!usuario) {
          return res.status(404).json({ error: "Usuario no encontrado" });
        }

        const usuarioActualizado = await prisma.usuario.update({
          where: { id },
          data: {
            email,
            password: password
              ? await bcrypt.hash(password, 10)
              : usuario.password,
            rol,
            activo,
          },
          select: camposPublicos,
        });

        return res.status(200).json({
          mensaje: "Usuario actualizado correctamente",
          usuario: usuarioActualizado,
        });
      } catch (err) {
        next(err);
      }
    }

    //Método PATCH: modifica solo los cambios enviados. Solo ADMIN
    async actualizarParcial(req: Request, res: Response, next: NextFunction) {
      try {
        const id = Number(req.params.id);
        const { email, password, rol, activo } = req.body;

        const usuario = await prisma.usuario.findUnique({
          where: { id },
        });

        if (!usuario) {
          return res.status(404).json({ error: "Usuario no encontrado" });
        }

        const data: Prisma.UsuarioUncheckedUpdateInput = {};
        if (email !== undefined) {
          data.email = email;
        }

        if (password !== undefined) {
          data.password = await bcrypt.hash(password, 10);
        }

        if (rol !== undefined) {
          data.rol = rol;
        }

        if (activo !== undefined) {
          data.activo = activo;
        }

        if (Object.keys(data).length === 0) {
          return res
            .status(400)
            .json({
              error: "No se proporcionaron campos válidos para actualizar",
            });
        }

        const usuarioActualizado = await prisma.usuario.update({
          where: { id },
          data,
          select: camposPublicos,
        });

        return res.status(200).json({
          mensaje: "Usuario actualizado correctamente",
          usuario: usuarioActualizado,
        });
      } catch (err) {
        next(err);
      }
    }

    //Método DELETE: solo ADMIN, baja lógica, no borra el registro
    async eliminar(req: Request, res: Response, next: NextFunction) {
      try {
        const id = Number(req.params.id);

        const usuario = await prisma.usuario.findUnique({
          where: { id }
        });

        if (!usuario || !usuario.activo) {
          return res.status(404).json({ error: "Usuario no encontrado" });
        }

        await prisma.usuario.update({
          where: { id },
          data: { activo: false }
        });

        return res.status(200).json({ mensaje: "Usuario dado de baja correctamente" });
      } catch (err) {
        next(err); // Pasa el error al middleware global de errores
      }
    }
  }
  

export default new UsuariosController();