import "dotenv/config";
import type { Request, Response, NextFunction } from "express";
import jsonwebtoken from "jsonwebtoken";
import type { Rol } from "../generated/prisma/enums.js"; 
import UsuariosModel from "../models/usuariosModels.js";

//Lo que se guarda dentro del token (no va la contraseña ni los datos sensibles)
export type UsuarioToken = { id: number; email: string; rol: Rol};

//Lo que queda en req.usuario: los datos actuales de la base, no los del token
export type UsuarioSesion = UsuarioToken & { id_empleado: number | null };

//Le avisamos a typescript que req puede tener la propiedad "usuario", así no hace falta
//escribir (req as any).usuario
declare global {
  namespace Express {
    interface Request {
      usuario?: UsuarioSesion;
    }
  }
}

//Si falta la clave secreta, la API no va a funcionar (mejor fallar al inicio que en cada login)
const SECRETO = process.env.JWT_TOKEN_SECRET;
if (!SECRETO) {
  throw new Error("Falta la variable JWT_TOKEN_SECRET en el archivo .env");
}

//Crea un token firmado que vence en una hora:
export function generarToken(id: number, email: string, rol: Rol) {
  return jsonwebtoken.sign({ id, email, rol }, SECRETO!, { expiresIn: "1h" });
}

//Autenticación. Verifica que llegue un token válido y el usuario siga activo
export async function verificarToken(req: Request, res: Response, next: NextFunction) {
  const [tipo, token] = (req.header("Authorization") ?? "").split(" ");

  if (tipo !== "Bearer" || !token) {
    return res.status(401).json({ error: 'Token requerido' });
  }

  //El token es auténtico y no venció?
  let datosToken: UsuarioToken;
  try {
    datosToken = jsonwebtoken.verify(token, SECRETO!) as UsuarioToken;        
  } catch (err) {
    const mensaje = err instanceof jsonwebtoken.TokenExpiredError ? "Token vencido" : "Token no válido";
    return res.status(401).json({ error: mensaje });
  }

  //El usuario y su empleado están activos? Se usa el rol actual, no el del token:
  try {
    const usuario = await UsuariosModel.obtenerParaToken(datosToken.id);
    if (!usuario || !usuario.activo || (usuario.empleado && !usuario.empleado.activo)) {
      return res.status(401).json({ error: "Usuario inactivo o inexistente" });
    }
    req.usuario = { id: usuario.id, email: usuario.email, rol: usuario.rol, id_empleado: usuario.id_empleado };
    next();
  } catch (err) {
    next(err);
  }
}

//Autorización: ¿qué podés hacer? Deja pasar solo a los roles indicados
//Uso: autorizar('ADMIN', 'ADMINISTRATIVO')
export const autorizar = (...rolesPermitidos: Rol[]) => (
  req: Request, res: Response, next: NextFunction) => {
    if (!req.usuario) {
      return res.status(401).json({ error: "Token requerido" });      
    }
    if (!rolesPermitidos.includes(req.usuario.rol)) {
      return res.status(403).json({ error: "No tiene permisos para realizar esta acción" });
    }
    next();
  };
