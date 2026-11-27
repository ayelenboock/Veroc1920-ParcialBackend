import type { Request, Response, NextFunction } from 'express';
import bcrypt from "bcrypt";
import { generarToken } from "../helpers/autenticacion.js";
import type { Prisma} from '../generated/prisma/client.js'
import type { Rol } from '../generated/prisma/enums.js';
import { crearError } from "../utils/crearError.js";
import UsuariosModel from "../models/usuariosModels.js";
import EmpleadosModel from '../models/empleadosModels.js';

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

        const empleado = await EmpleadosModel.obtenerPorId(Number(id_empleado));

        if (!empleado || !empleado.activo) {
          throw crearError(400, "Empleado no encontrado o inactivo");
        }

        const usuario = await UsuariosModel.crear({
          email,
          password: await bcrypt.hash(password, 10),
          id_empleado: empleado.id_empleado,
          rol: rolPorPuesto(empleado.puesto),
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

        const usuario = await UsuariosModel.obtenerPorEmail(email);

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
        const usuarios = await UsuariosModel.obtenerTodos();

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

        const usuario = await UsuariosModel.obtenerDetalle(id);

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

        if (id === req.usuario!.id && (activo === false || (rol !== undefined && rol !== 'ADMIN'))) {
          return res.status(400).json({ error: "No puede desactivarse ni quitarse el rol ADMIN a sí mismo" });
        }

        const usuario = await UsuariosModel.obtenerPorId(id);
        if (!usuario) {
          return res.status(404).json({ error: "Usuario no encontrado" });
        }

        const usuarioActualizado = await UsuariosModel.actualizar(id,{
          email,
          password: password
            ? await bcrypt.hash(password, 10)
            : usuario.password,
          rol,
          activo,          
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

        if (id === req.usuario!.id && (activo === false || (rol !== undefined && rol !== 'ADMIN'))) {
          return res.status(400).json({ error: "No puede desactivarse ni quitarse el rol ADMIN a sí mismo" });
        }

        const usuario = await UsuariosModel.obtenerPorId(id);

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

        const usuarioActualizado = await UsuariosModel.actualizar(id, data);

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

        if (id === req.usuario!.id) {
          return res.status(400).json({ error: "No puede darse de baja a sí mismo" });
        }

        const usuario = await UsuariosModel.obtenerPorId(id);

        if (!usuario || !usuario.activo) {
          return res.status(404).json({ error: "Usuario no encontrado" });
        }

        await UsuariosModel.eliminar(id);

        return res.status(200).json({ mensaje: "Usuario dado de baja correctamente" });
      } catch (err) {
        next(err); // Pasa el error al middleware global de errores
      }
    }
  } 

export default new UsuariosController();